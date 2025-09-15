#!/usr/bin/env node

/**
 * Setup script for local vector database migration
 * This script will:
 * 1. Start the PostgreSQL Docker container
 * 2. Wait for the database to be ready
 * 3. Run the migration from Pinecone to pgvector
 * 4. Verify the migration was successful
 */

import { spawn } from 'child_process';
import { Pool } from 'pg';
import { config } from 'dotenv';
import fs from 'fs';
import path from 'path';

// Load environment variables
config({ path: './env.local' });

// Database configuration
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

class LocalVectorDBSetup {
  constructor() {
    this.dbPool = null;
    this.maxRetries = 30;
    this.retryDelay = 2000;
  }

  // Start Docker container
  async startDockerContainer() {
    console.log('🐳 Starting PostgreSQL Docker container...');
    
    return new Promise((resolve, reject) => {
      const dockerProcess = spawn('docker-compose', ['up', '-d'], {
        stdio: 'inherit',
        cwd: process.cwd()
      });

      dockerProcess.on('close', (code) => {
        if (code === 0) {
          console.log('✅ Docker container started successfully');
          resolve();
        } else {
          console.error('❌ Failed to start Docker container');
          reject(new Error(`Docker process exited with code ${code}`));
        }
      });

      dockerProcess.on('error', (error) => {
        console.error('❌ Error starting Docker container:', error.message);
        reject(error);
      });
    });
  }

  // Wait for database to be ready
  async waitForDatabase() {
    console.log('⏳ Waiting for database to be ready...');
    
    this.dbPool = new Pool(dbConfig);
    
    for (let i = 0; i < this.maxRetries; i++) {
      try {
        const client = await this.dbPool.connect();
        await client.query('SELECT NOW()');
        client.release();
        console.log('✅ Database is ready');
        return true;
      } catch (error) {
        if (i < this.maxRetries - 1) {
          console.log(`   Attempt ${i + 1}/${this.maxRetries} - Database not ready yet, waiting...`);
          await this.sleep(this.retryDelay);
        } else {
          console.error('❌ Database failed to become ready:', error.message);
          throw error;
        }
      }
    }
  }

  // Test database connection and pgvector extension
  async testDatabaseSetup() {
    console.log('🔍 Testing database setup...');
    
    try {
      const client = await this.dbPool.connect();
      
      // Test basic connection
      const timeResult = await client.query('SELECT NOW()');
      console.log(`   Database time: ${timeResult.rows[0].now}`);
      
      // Test pgvector extension
      const vectorResult = await client.query("SELECT * FROM pg_extension WHERE extname = 'vector'");
      if (vectorResult.rows.length > 0) {
        console.log('   ✅ pgvector extension is installed');
      } else {
        throw new Error('pgvector extension is not installed');
      }
      
      // Test tables exist
      const tablesResult = await client.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name IN ('document_embeddings', 'documents', 'pinecone_migration')
      `);
      
      const expectedTables = ['document_embeddings', 'documents', 'pinecone_migration'];
      const existingTables = tablesResult.rows.map(row => row.table_name);
      
      for (const table of expectedTables) {
        if (existingTables.includes(table)) {
          console.log(`   ✅ Table '${table}' exists`);
        } else {
          console.log(`   ⚠️  Table '${table}' does not exist`);
        }
      }
      
      client.release();
      console.log('✅ Database setup test completed');
      
    } catch (error) {
      console.error('❌ Database setup test failed:', error.message);
      throw error;
    }
  }

  // Run the migration
  async runMigration() {
    console.log('🚀 Starting migration from Pinecone to pgvector...');
    
    try {
      // Import and run the migration script
      const { default: PineconeToPgVectorMigration } = await import('./migrateFromPinecone.js');
      const migration = new PineconeToPgVectorMigration();
      
      await migration.run();
      console.log('✅ Migration completed successfully');
      
    } catch (error) {
      console.error('❌ Migration failed:', error.message);
      throw error;
    }
  }

  // Verify migration results
  async verifyMigration() {
    console.log('🔍 Verifying migration results...');
    
    try {
      const client = await this.dbPool.connect();
      
      // Check total embeddings
      const embeddingsResult = await client.query('SELECT COUNT(*) as count FROM document_embeddings');
      const totalEmbeddings = parseInt(embeddingsResult.rows[0].count);
      
      // Check migration mapping
      const migrationResult = await client.query('SELECT COUNT(*) as count FROM pinecone_migration');
      const migratedVectors = parseInt(migrationResult.rows[0].count);
      
      // Check documents
      const documentsResult = await client.query('SELECT COUNT(*) as count FROM documents');
      const totalDocuments = parseInt(documentsResult.rows[0].count);
      
      console.log(`   Total embeddings: ${totalEmbeddings}`);
      console.log(`   Migrated vectors: ${migratedVectors}`);
      console.log(`   Total documents: ${totalDocuments}`);
      
      if (totalEmbeddings > 0 && migratedVectors > 0) {
        console.log('✅ Migration verification successful');
        return true;
      } else {
        console.log('⚠️  Migration may not have completed successfully');
        return false;
      }
      
      client.release();
      
    } catch (error) {
      console.error('❌ Migration verification failed:', error.message);
      throw error;
    }
  }

  // Test vector search functionality
  async testVectorSearch() {
    console.log('🔍 Testing vector search functionality...');
    
    try {
      const client = await this.dbPool.connect();
      
      // Create a test embedding (dummy vector)
      const testVector = new Array(1536).fill(0.1);
      
      const searchQuery = `
        SELECT 
          de.content_chunk,
          de.metadata,
          1 - (de.embedding <=> $1::vector) as similarity_score
        FROM document_embeddings de
        WHERE de.embedding IS NOT NULL
        LIMIT 5;
      `;
      
      const result = await client.query(searchQuery, [JSON.stringify(testVector)]);
      
      if (result.rows.length > 0) {
        console.log(`   ✅ Vector search returned ${result.rows.length} results`);
        console.log(`   Sample similarity score: ${result.rows[0].similarity_score}`);
      } else {
        console.log('   ⚠️  No results returned from vector search');
      }
      
      client.release();
      
    } catch (error) {
      console.error('❌ Vector search test failed:', error.message);
      throw error;
    }
  }

  // Cleanup resources
  async cleanup() {
    if (this.dbPool) {
      await this.dbPool.end();
      console.log('🔌 Database connection closed');
    }
  }

  // Utility function for delays
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Main setup process
  async run() {
    try {
      console.log('🚀 Starting local vector database setup...');
      console.log('='.repeat(60));
      
      // Step 1: Start Docker container
      await this.startDockerContainer();
      
      // Step 2: Wait for database to be ready
      await this.waitForDatabase();
      
      // Step 3: Test database setup
      await this.testDatabaseSetup();
      
      // Step 4: Run migration (optional - only if Pinecone data exists)
      console.log('\n📋 Migration Options:');
      console.log('1. Skip migration (if you want to start fresh)');
      console.log('2. Run migration from Pinecone (if you have existing data)');
      
      // For now, we'll skip the migration and just verify the setup
      console.log('\n⏭️  Skipping migration for now. You can run it later with:');
      console.log('   npm run migrate:pinecone');
      
      // Step 5: Test vector search functionality
      await this.testVectorSearch();
      
      console.log('\n✅ Local vector database setup completed successfully!');
      console.log('\n📋 Next steps:');
      console.log('1. Update your application to use the local pgvector RAG system');
      console.log('2. Run migration from Pinecone if needed: npm run migrate:pinecone');
      console.log('3. Test your application with the new local database');
      
    } catch (error) {
      console.error('\n❌ Setup failed:', error.message);
      process.exit(1);
    } finally {
      await this.cleanup();
    }
  }
}

// Run the setup
if (import.meta.url === `file://${process.argv[1]}`) {
  const setup = new LocalVectorDBSetup();
  setup.run().catch(console.error);
}

export default LocalVectorDBSetup;
