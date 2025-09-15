#!/usr/bin/env node

/**
 * Simple migration script to move data from Pinecone to pgvector
 */

import { Pinecone } from '@pinecone-database/pinecone';
import { Pool } from 'pg';
import { config } from 'dotenv';

// Load environment variables
config({ path: './env.local' });

async function migrateData() {
  console.log('🚀 Starting Pinecone to pgvector migration...');
  console.log('='.repeat(60));

  try {
    // Initialize Pinecone
    console.log('1. Connecting to Pinecone...');
    const pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });
    
    const index = pinecone.index(process.env.PINECONE_INDEX_NAME || 'kimibot');
    console.log('✅ Connected to Pinecone');

    // Initialize PostgreSQL
    console.log('\n2. Connecting to PostgreSQL...');
    const dbPool = new Pool({
      user: 'kimi',
      host: 'localhost',
      database: 'kimidb',
      password: 'kimi_password',
      port: 5432,
    });
    
    const client = await dbPool.connect();
    console.log('✅ Connected to PostgreSQL');

    // Get Pinecone stats
    console.log('\n3. Getting Pinecone statistics...');
    const stats = await index.describeIndexStats();
    const totalVectors = stats.namespaces.default?.recordCount || 0;
    console.log(`   Total vectors in Pinecone: ${totalVectors}`);

    if (totalVectors === 0) {
      console.log('ℹ️  No vectors to migrate');
      return;
    }

    // Export vectors from Pinecone
    console.log('\n4. Exporting vectors from Pinecone...');
    const dummyVector = new Array(1536).fill(0.1);
    const vectors = [];
    
    // Get all vectors in batches
    let batchCount = 0;
    const batchSize = 50;
    
    while (vectors.length < totalVectors && batchCount < 10) { // Safety limit
      try {
        const response = await index.query({
          vector: dummyVector,
          topK: batchSize,
          includeMetadata: true,
          includeValues: true,
        });

        if (response.matches && response.matches.length > 0) {
          // Filter out duplicates
          const newVectors = response.matches.filter(match => 
            !vectors.some(existing => existing.id === match.id)
          );
          
          vectors.push(...newVectors);
          console.log(`   Exported ${vectors.length}/${totalVectors} vectors...`);
          
          if (response.matches.length < batchSize) {
            break; // No more vectors
          }
        } else {
          break;
        }
        
        batchCount++;
      } catch (error) {
        console.error(`   Error in batch ${batchCount}:`, error.message);
        break;
      }
    }

    console.log(`✅ Exported ${vectors.length} vectors from Pinecone`);

    // Import vectors to PostgreSQL
    console.log('\n5. Importing vectors to PostgreSQL...');
    
    await client.query('BEGIN');
    
    let importedCount = 0;
    let errorCount = 0;

    for (const vector of vectors) {
      try {
        // Extract metadata
        const metadata = vector.metadata || {};
        const contentChunk = metadata.text || metadata.content || '';
        const documentId = metadata.document_id || `pinecone_${vector.id}`;
        const chunkIndex = metadata.chunk_index || 0;

        // Insert into document_embeddings table
        const insertQuery = `
          INSERT INTO document_embeddings (document_id, content_chunk, embedding, chunk_index, metadata)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING embedding_id
        `;
        
        const result = await client.query(insertQuery, [
          documentId,
          contentChunk,
          JSON.stringify(vector.values), // Convert array to JSON string for vector type
          chunkIndex,
          JSON.stringify(metadata)
        ]);

        const localEmbeddingId = result.rows[0].embedding_id;

        // Record the migration mapping
        const migrationQuery = `
          INSERT INTO pinecone_migration (pinecone_id, local_embedding_id, metadata)
          VALUES ($1, $2, $3)
          ON CONFLICT (pinecone_id) DO UPDATE SET
            local_embedding_id = EXCLUDED.local_embedding_id,
            metadata = EXCLUDED.metadata
        `;
        
        await client.query(migrationQuery, [
          vector.id,
          localEmbeddingId,
          JSON.stringify({ migrated_at: new Date().toISOString() })
        ]);

        importedCount++;
        
        if (importedCount % 10 === 0) {
          console.log(`   Imported ${importedCount}/${vectors.length} vectors...`);
        }

      } catch (vectorError) {
        console.error(`❌ Error migrating vector ${vector.id}:`, vectorError.message);
        errorCount++;
      }
    }

    await client.query('COMMIT');
    console.log(`✅ Successfully imported ${importedCount} vectors to PostgreSQL`);

    // Create document records
    console.log('\n6. Creating document records...');
    
    // Get unique document_ids from embeddings
    const uniqueDocs = await client.query(`
      SELECT DISTINCT document_id, metadata
      FROM document_embeddings
      WHERE document_id LIKE 'pinecone_%'
    `);

    for (const doc of uniqueDocs.rows) {
      try {
        const metadata = JSON.parse(doc.metadata || '{}');
        const fileName = metadata.file_name || `document_${doc.document_id}`;
        const documentType = metadata.document_type || 'unknown';

        // Insert into documents table if not exists
        const insertQuery = `
          INSERT INTO documents (document_id, document_type, file_name, metadata)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (document_id) DO NOTHING
        `;
        
        await client.query(insertQuery, [
          doc.document_id,
          documentType,
          fileName,
          doc.metadata
        ]);

      } catch (docError) {
        console.error(`❌ Error creating document ${doc.document_id}:`, docError.message);
      }
    }

    console.log(`✅ Created ${uniqueDocs.rows.length} document records`);

    // Final verification
    console.log('\n7. Verification...');
    const finalStats = await client.query(`
      SELECT 
        (SELECT COUNT(*) FROM document_embeddings) as total_embeddings,
        (SELECT COUNT(*) FROM documents) as total_documents,
        (SELECT COUNT(*) FROM pinecone_migration) as migrated_vectors
    `);
    
    const finalStatsData = finalStats.rows[0];
    console.log(`   Total embeddings: ${finalStatsData.total_embeddings}`);
    console.log(`   Total documents: ${finalStatsData.total_documents}`);
    console.log(`   Migrated vectors: ${finalStatsData.migrated_vectors}`);

    console.log('\n🎉 Migration completed successfully!');
    console.log(`📊 Summary:`);
    console.log(`   - Vectors exported from Pinecone: ${vectors.length}`);
    console.log(`   - Vectors imported to PostgreSQL: ${importedCount}`);
    console.log(`   - Errors: ${errorCount}`);
    console.log(`   - Documents created: ${uniqueDocs.rows.length}`);

    client.release();
    await dbPool.end();

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('Full error:', error);
  }
}

// Run the migration
migrateData().catch(console.error);
