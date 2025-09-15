// Database initialization script for KIMI Bot
 
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { Pool } from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment from .env.local to mirror Next.js behavior when running this script directly
try {
  dotenv.config({ path: path.join(process.cwd(), '.env.local') });
  console.log('🔑 Environment loaded from .env.local');
} catch {}

// Database configuration
const dbConfig = {
  user: process.env.DB_USER || 'kimi_user',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'kimi_bot',
  password: process.env.DB_PASSWORD || 'kimi_password',
  port: process.env.DB_PORT || 5432,
};

async function initializeDatabase() {
  const pool = new Pool(dbConfig);
  
  try {
    console.log('Connecting to PostgreSQL database...');
    
    // Test connection
    const client = await pool.connect();
    console.log('✅ Database connection successful');
    
    // Read and execute schema
    const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('📋 Executing database schema...');
    await client.query(schema);
    console.log('✅ Database schema created successfully');
    
    // Verify tables were created
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `;
    
    const result = await client.query(tablesQuery);
    console.log('📊 Created tables:');
    result.rows.forEach(row => {
      console.log(`  - ${row.table_name}`);
    });
    
    // Check if pgvector extension is available
    try {
      await client.query('CREATE EXTENSION IF NOT EXISTS vector;');
      console.log('✅ pgvector extension enabled');
    } catch (error) {
      console.log('⚠️  pgvector extension not available - vector search will be limited');
      console.log('   Install pgvector: https://github.com/pgvector/pgvector');
    }
    
    client.release();
    console.log('🎉 Database initialization completed successfully!');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    console.error('Full error:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run initialization if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  initializeDatabase();
}

export default initializeDatabase;
