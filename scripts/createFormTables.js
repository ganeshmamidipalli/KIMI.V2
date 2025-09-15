import pkg from 'pg';
const { Pool } = pkg;

// Database configuration
const dbConfig = {
  user: process.env.DB_USER || 'kimi',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'kimidb',
  password: process.env.DB_PASSWORD || 'kimi_password',
  port: process.env.DB_PORT || 5432,
};

const pool = new Pool(dbConfig);

async function createFormTables() {
  const client = await pool.connect();
  
  try {
    console.log('Creating form-related tables...');

    // Thread states table for storing form data
    const threadStatesQuery = `
      CREATE TABLE IF NOT EXISTS thread_states (
        id SERIAL PRIMARY KEY,
        thread_id VARCHAR(255) UNIQUE NOT NULL,
        state JSONB NOT NULL DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // Agreement generations table for tracking document generation
    const agreementGenerationsQuery = `
      CREATE TABLE IF NOT EXISTS agreement_generations (
        id SERIAL PRIMARY KEY,
        generation_id VARCHAR(255) UNIQUE NOT NULL,
        thread_id VARCHAR(255) NOT NULL,
        docx_url VARCHAR(500),
        pdf_url VARCHAR(500),
        payload JSONB NOT NULL DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // Create indexes for better performance
    const indexesQuery = `
      CREATE INDEX IF NOT EXISTS idx_thread_states_thread_id ON thread_states(thread_id);
      CREATE INDEX IF NOT EXISTS idx_agreement_generations_thread_id ON agreement_generations(thread_id);
      CREATE INDEX IF NOT EXISTS idx_agreement_generations_generation_id ON agreement_generations(generation_id);
    `;

    await client.query(threadStatesQuery);
    console.log('✅ Created thread_states table');

    await client.query(agreementGenerationsQuery);
    console.log('✅ Created agreement_generations table');

    await client.query(indexesQuery);
    console.log('✅ Created indexes');

    console.log('\n🎉 All form tables created successfully!');

  } catch (error) {
    console.error('Error creating form tables:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

createFormTables();
