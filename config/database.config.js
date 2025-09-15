// Database configuration for KIMI Bot
export const databaseConfig = {
  development: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'kimi_bot_dev',
    user: process.env.DB_USER || 'kimi_user',
    password: process.env.DB_PASSWORD || 'kimi_password',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  },
  production: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'kimi_bot',
    user: process.env.DB_USER || 'kimi_user',
    password: process.env.DB_PASSWORD || 'kimi_password',
    max: 50,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
    ssl: {
      rejectUnauthorized: false
    }
  }
};

export const vectorConfig = {
  // OpenAI Embeddings
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
    dimensions: 1536
  },
  
  // Pinecone (Alternative)
  pinecone: {
    apiKey: process.env.PINECONE_API_KEY,
    indexName: process.env.PINECONE_INDEX_NAME || 'kimi_embeddings',
    namespace: process.env.PINECONE_NAMESPACE || 'default'
  },
  
  // PostgreSQL with pgvector
  postgres: {
    host: process.env.VECTOR_DB_HOST || process.env.DB_HOST || 'localhost',
    port: process.env.VECTOR_DB_PORT || process.env.DB_PORT || 5432,
    database: process.env.VECTOR_DB_NAME || process.env.DB_NAME || 'kimi_bot',
    user: process.env.VECTOR_DB_USER || process.env.DB_USER || 'kimi_user',
    password: process.env.VECTOR_DB_PASSWORD || process.env.DB_PASSWORD || 'kimi_password'
  }
};

export const approvalWorkflow = {
  thresholds: {
    pmo: 0, // Always required
    evp: 250000, // $250k
    finance: 250000, // $250k
    contracts: 250000, // $250k
    president: 500000 // $500k
  },
  
  emails: {
    pmo: process.env.PMO_EMAIL || 'pmo@knowmadics.com',
    evp: process.env.EVP_EMAIL || 'evp@knowmadics.com',
    finance: process.env.FINANCE_EMAIL || 'finance@knowmadics.com',
    contracts: process.env.CONTRACTS_EMAIL || 'contracts@knowmadics.com',
    president: process.env.PRESIDENT_EMAIL || 'president@knowmadics.com'
  }
};

export const fileUpload = {
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760, // 10MB
  allowedTypes: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'image/jpeg',
    'image/png'
  ],
  uploadDir: process.env.UPLOAD_DIR || './uploads'
};

export default {
  database: databaseConfig,
  vector: vectorConfig,
  approvalWorkflow,
  fileUpload
};
