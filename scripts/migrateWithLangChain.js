#!/usr/bin/env node

/**
 * Migration script using LangChain to export vectors from Pinecone
 */

import { Pinecone } from '@pinecone-database/pinecone';
import { PineconeStore } from '@langchain/pinecone';
import { OpenAIEmbeddings } from '@langchain/openai';
import { Pool } from 'pg';
import { config } from 'dotenv';

// Load environment variables
config({ path: './env.local' });

// Database configuration
const dbConfig = {
  user: 'kimi',
  host: 'localhost',
  database: 'kimidb',
  password: 'kimi_password',
  port: 5432,
};

async function migrateWithLangChain() {
  console.log('🚀 Starting LangChain-based migration...');
  console.log('='.repeat(60));

  try {
    // Initialize Pinecone
    console.log('1. Connecting to Pinecone...');
    const pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });
    
    const index = pinecone.index(process.env.PINECONE_INDEX_NAME || 'kimibot');
    console.log('✅ Connected to Pinecone');

    // Initialize embeddings
    const embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: "text-embedding-ada-002",
    });

    // Initialize vector store
    const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
      pineconeIndex: index,
      namespace: process.env.PINECONE_NAMESPACE || "default",
    });
    console.log('✅ Vector store initialized');

    // Get stats
    const stats = await index.describeIndexStats();
    const totalVectors = stats.totalRecordCount;
    console.log(`📊 Total vectors to migrate: ${totalVectors}`);

    // Initialize PostgreSQL
    console.log('\n2. Connecting to PostgreSQL...');
    const dbPool = new Pool(dbConfig);
    const client = await dbPool.connect();
    console.log('✅ Connected to PostgreSQL');

    // Export vectors in batches using search
    console.log('\n3. Exporting vectors from Pinecone...');
    const exportedVectors = [];
    const batchSize = 50;
    let batchCount = 0;
    const maxBatches = Math.ceil(totalVectors / batchSize) + 2; // Buffer for safety

    // Use different search terms to get diverse results
    const searchTerms = [
      "procurement", "vendor", "quote", "contract", "sourcing",
      "the", "and", "or", "for", "with", "in", "on", "at", "to", "of",
      "azure", "microsoft", "government", "subscription", "service"
    ];

    const seenIds = new Set();

    while (exportedVectors.length < totalVectors && batchCount < maxBatches) {
      try {
        const searchTerm = searchTerms[batchCount % searchTerms.length];
        console.log(`   Batch ${batchCount + 1}: Searching for "${searchTerm}"`);
        
        const results = await vectorStore.similaritySearch(searchTerm, batchSize);
        
        if (results.length === 0) {
          console.log(`   No results for "${searchTerm}", trying next term...`);
          batchCount++;
          continue;
        }

        // Filter out duplicates using content hash
        const newResults = results.filter(result => {
          const contentHash = result.pageContent.substring(0, 100);
          if (seenIds.has(contentHash)) {
            return false;
          }
          seenIds.add(contentHash);
          return true;
        });

        exportedVectors.push(...newResults);
        console.log(`   Found ${results.length} results, ${newResults.length} new, total: ${exportedVectors.length}`);

        if (results.length < batchSize) {
          console.log(`   Fewer results than batch size, trying next search term...`);
        }

        batchCount++;
        
        // Safety check to prevent infinite loops
        if (batchCount >= maxBatches) {
          console.log(`   Reached maximum batch limit (${maxBatches}), stopping export`);
          break;
        }

      } catch (batchError) {
        console.error(`   Error in batch ${batchCount}:`, batchError.message);
        batchCount++;
      }
    }

    console.log(`✅ Exported ${exportedVectors.length} vectors from Pinecone`);

    // Import vectors to PostgreSQL
    console.log('\n4. Importing vectors to PostgreSQL...');
    
    await client.query('BEGIN');
    
    let importedCount = 0;
    let errorCount = 0;

    for (const vector of exportedVectors) {
      try {
        // Extract metadata
        const metadata = vector.metadata || {};
        const contentChunk = vector.pageContent || '';
        
        // Generate a unique document ID
        const documentId = `pinecone_${Date.now()}_${importedCount}`;
        const chunkIndex = metadata.chunkIndex || 0;

        // First, create the document record
        const fileName = metadata.filename || `document_${documentId}`;
        const documentType = metadata.source || 'unknown';
        
        const insertDocumentQuery = `
          INSERT INTO documents (document_id, document_type, file_name, metadata)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (document_id) DO NOTHING
        `;
        
        await client.query(insertDocumentQuery, [
          documentId,
          documentType,
          fileName,
          JSON.stringify(metadata)
        ]);

        // Generate embedding for the content
        const embedding = await embeddings.embedQuery(contentChunk);

        // Insert into document_embeddings table
        const insertQuery = `
          INSERT INTO document_embeddings (document_id, content_chunk, embedding, chunk_index, metadata)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING embedding_id
        `;
        
        const result = await client.query(insertQuery, [
          documentId,
          contentChunk,
          JSON.stringify(embedding), // Convert array to JSON string for vector type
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
          documentId, // Using documentId as pinecone_id since we don't have the original ID
          localEmbeddingId,
          JSON.stringify({ 
            migrated_at: new Date().toISOString(),
            original_content: contentChunk.substring(0, 200) // Store first 200 chars for reference
          })
        ]);

        importedCount++;
        
        if (importedCount % 10 === 0) {
          console.log(`   Imported ${importedCount}/${exportedVectors.length} vectors...`);
        }

      } catch (vectorError) {
        console.error(`❌ Error migrating vector:`, vectorError.message);
        errorCount++;
      }
    }

    await client.query('COMMIT');
    console.log(`✅ Successfully imported ${importedCount} vectors to PostgreSQL`);

    // Create document records
    console.log('\n5. Creating document records...');
    
    // Get unique document_ids from embeddings
    const uniqueDocs = await client.query(`
      SELECT DISTINCT document_id, metadata
      FROM document_embeddings
      WHERE document_id LIKE 'pinecone_%'
    `);

    for (const doc of uniqueDocs.rows) {
      try {
        const metadata = JSON.parse(doc.metadata || '{}');
        const fileName = metadata.filename || `document_${doc.document_id}`;
        const documentType = metadata.source || 'unknown';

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
    console.log('\n6. Verification...');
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
    console.log(`   - Vectors exported from Pinecone: ${exportedVectors.length}`);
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
migrateWithLangChain().catch(console.error);
