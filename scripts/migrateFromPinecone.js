#!/usr/bin/env node

/**
 * Migration script to export embeddings from Pinecone and import them to local pgvector database
 * This script will:
 * 1. Connect to Pinecone and export all vectors
 * 2. Connect to local PostgreSQL with pgvector
 * 3. Import the vectors into the local database
 * 4. Create a mapping between Pinecone IDs and local IDs
 */

import { Pinecone } from '@pinecone-database/pinecone';
import { Pool } from 'pg';
import { config } from 'dotenv';
import fs from 'fs';
import path from 'path';

// Load environment variables
config({ path: './env.local' });

// Database configuration for local PostgreSQL
const dbConfig = {
  user: 'kimi',
  host: 'localhost',
  database: 'kimidb',
  password: 'kimi_password',
  port: 5432,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

// Pinecone configuration
const pineconeConfig = {
  apiKey: process.env.PINECONE_API_KEY,
  indexName: process.env.PINECONE_INDEX_NAME || 'kimibot',
  namespace: process.env.PINECONE_NAMESPACE || 'default',
  dimension: parseInt(process.env.PINECONE_DIMENSIONS) || 1536,
};

class PineconeToPgVectorMigration {
  constructor() {
    this.pinecone = null;
    this.index = null;
    this.dbPool = null;
    this.migrationStats = {
      totalVectors: 0,
      migratedVectors: 0,
      errors: 0,
      skipped: 0,
    };
  }

  async initialize() {
    console.log('🚀 Initializing Pinecone to pgvector migration...');
    
    try {
      // Initialize Pinecone
      this.pinecone = new Pinecone({
        apiKey: pineconeConfig.apiKey,
      });
      
      this.index = this.pinecone.index(pineconeConfig.indexName);
      console.log(`✅ Connected to Pinecone index: ${pineconeConfig.indexName}`);

      // Initialize PostgreSQL connection
      this.dbPool = new Pool(dbConfig);
      
      // Test database connection
      const client = await this.dbPool.connect();
      await client.query('SELECT NOW()');
      client.release();
      console.log('✅ Connected to local PostgreSQL database');

      // Check if pgvector extension is available
      const vectorCheck = await this.dbPool.query('SELECT * FROM pg_extension WHERE extname = \'vector\'');
      if (vectorCheck.rows.length === 0) {
        throw new Error('pgvector extension is not installed in the database');
      }
      console.log('✅ pgvector extension is available');

    } catch (error) {
      console.error('❌ Initialization failed:', error.message);
      throw error;
    }
  }

  async getPineconeStats() {
    try {
      const stats = await this.index.describeIndexStats();
      console.log('📊 Pinecone Index Statistics:');
      console.log(`   Total vectors: ${stats.totalVectorCount}`);
      console.log(`   Namespaces: ${Object.keys(stats.namespaces || {}).length}`);
      
      if (stats.namespaces && stats.namespaces[pineconeConfig.namespace]) {
        const namespaceStats = stats.namespaces[pineconeConfig.namespace];
        console.log(`   Vectors in namespace '${pineconeConfig.namespace}': ${namespaceStats.vectorCount}`);
        this.migrationStats.totalVectors = namespaceStats.vectorCount;
      }
      
      return stats;
    } catch (error) {
      console.error('❌ Failed to get Pinecone stats:', error.message);
      throw error;
    }
  }

  async exportVectorsFromPinecone(batchSize = 100) {
    console.log(`📤 Exporting vectors from Pinecone (batch size: ${batchSize})...`);
    
    const vectors = [];
    const dummyVector = new Array(pineconeConfig.dimension).fill(0.1);

    try {
      // First, get the total count
      const stats = await this.index.describeIndexStats();
      const totalVectors = stats.namespaces[pineconeConfig.namespace]?.recordCount || 0;
      console.log(`   Total vectors to export: ${totalVectors}`);
      
      if (totalVectors === 0) {
        console.log('ℹ️  No vectors found in Pinecone index');
        return vectors;
      }

      // Export vectors in batches using similarity search
      let exportedCount = 0;
      const maxBatches = Math.ceil(totalVectors / batchSize) + 1; // Add buffer for potential duplicates
      
      for (let batch = 0; batch < maxBatches; batch++) {
        try {
          const response = await this.index.query({
            vector: dummyVector,
            topK: batchSize,
            includeMetadata: true,
            includeValues: true,
          });

          if (response.matches && response.matches.length > 0) {
            // Filter out vectors we've already seen
            const newVectors = response.matches.filter(match => 
              !vectors.some(existing => existing.id === match.id)
            );
            
            vectors.push(...newVectors);
            exportedCount += newVectors.length;
            
            console.log(`   Exported ${exportedCount}/${totalVectors} vectors...`);
            
            // If we got fewer results than requested, we're done
            if (response.matches.length < batchSize) {
              break;
            }
            
            // If we've exported all vectors, we're done
            if (exportedCount >= totalVectors) {
              break;
            }
          } else {
            break;
          }
        } catch (batchError) {
          console.error(`   Error in batch ${batch}:`, batchError.message);
          break;
        }
      }

      console.log(`✅ Successfully exported ${vectors.length} vectors from Pinecone`);
      return vectors;
    } catch (error) {
      console.error('❌ Failed to export vectors from Pinecone:', error.message);
      throw error;
    }
  }

  async importVectorsToPgVector(vectors) {
    console.log(`📥 Importing ${vectors.length} vectors to pgvector...`);
    
    const client = await this.dbPool.connect();
    
    try {
      await client.query('BEGIN');

      for (let i = 0; i < vectors.length; i++) {
        const vector = vectors[i];
        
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

          this.migrationStats.migratedVectors++;
          
          if (i % 10 === 0) {
            console.log(`   Migrated ${i + 1}/${vectors.length} vectors...`);
          }

        } catch (vectorError) {
          console.error(`❌ Error migrating vector ${vector.id}:`, vectorError.message);
          this.migrationStats.errors++;
        }
      }

      await client.query('COMMIT');
      console.log(`✅ Successfully imported ${this.migrationStats.migratedVectors} vectors to pgvector`);

    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Failed to import vectors to pgvector:', error.message);
      throw error;
    } finally {
      client.release();
    }
  }

  async createDocumentsFromMetadata() {
    console.log('📄 Creating document records from metadata...');
    
    const client = await this.dbPool.connect();
    
    try {
      // Get unique document_ids from embeddings
      const query = `
        SELECT DISTINCT document_id, metadata
        FROM document_embeddings
        WHERE document_id LIKE 'pinecone_%'
      `;
      
      const result = await client.query(query);
      const documents = result.rows;

      for (const doc of documents) {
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

      console.log(`✅ Created ${documents.length} document records`);

    } catch (error) {
      console.error('❌ Failed to create document records:', error.message);
      throw error;
    } finally {
      client.release();
    }
  }

  async generateMigrationReport() {
    console.log('\n📊 Migration Report:');
    console.log('='.repeat(50));
    console.log(`Total vectors in Pinecone: ${this.migrationStats.totalVectors}`);
    console.log(`Successfully migrated: ${this.migrationStats.migratedVectors}`);
    console.log(`Errors: ${this.migrationStats.errors}`);
    console.log(`Skipped: ${this.migrationStats.skipped}`);
    
    if (this.migrationStats.errors > 0) {
      console.log('\n⚠️  Some vectors failed to migrate. Check the logs above for details.');
    }
    
    if (this.migrationStats.migratedVectors > 0) {
      console.log('\n✅ Migration completed successfully!');
      console.log('You can now update your application to use the local pgvector database.');
    }
  }

  async cleanup() {
    if (this.dbPool) {
      await this.dbPool.end();
      console.log('🔌 Database connection closed');
    }
  }

  async run() {
    try {
      await this.initialize();
      await this.getPineconeStats();
      
      const vectors = await this.exportVectorsFromPinecone();
      
      if (vectors.length === 0) {
        console.log('ℹ️  No vectors found in Pinecone. Nothing to migrate.');
        return;
      }

      await this.importVectorsToPgVector(vectors);
      await this.createDocumentsFromMetadata();
      await this.generateMigrationReport();

    } catch (error) {
      console.error('❌ Migration failed:', error.message);
      process.exit(1);
    } finally {
      await this.cleanup();
    }
  }
}

// Run the migration
if (import.meta.url === `file://${process.argv[1]}`) {
  const migration = new PineconeToPgVectorMigration();
  migration.run().catch(console.error);
}

export default PineconeToPgVectorMigration;
