-- Enable the pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create a database for KIMI bot (if it doesn't exist)
-- Note: The database 'kimidb' is already created by the POSTGRES_DB environment variable

-- Switch to the kimidb database context
\c kimidb;

-- Enable pgvector extension in the kimidb database
CREATE EXTENSION IF NOT EXISTS vector;

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    user_id VARCHAR(255) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    department VARCHAR(100),
    role VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create chat_sessions table
CREATE TABLE IF NOT EXISTS chat_sessions (
    session_id VARCHAR(255) PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- Create chat_messages table
CREATE TABLE IF NOT EXISTS chat_messages (
    message_id SERIAL PRIMARY KEY,
    session_id VARCHAR(255) NOT NULL,
    message_type VARCHAR(50) NOT NULL, -- 'user' or 'assistant'
    content TEXT NOT NULL,
    metadata JSONB,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES chat_sessions(session_id)
);

-- Create procurement_projects table
CREATE TABLE IF NOT EXISTS procurement_projects (
    project_id VARCHAR(255) PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    session_id VARCHAR(255) NOT NULL,
    project_name VARCHAR(255) NOT NULL,
    description TEXT,
    estimated_budget DECIMAL(15,2),
    project_type VARCHAR(100),
    urgency_level VARCHAR(50),
    timeline_days INTEGER,
    status VARCHAR(50) DEFAULT 'draft',
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (session_id) REFERENCES chat_sessions(session_id)
);

-- Create vendors table
CREATE TABLE IF NOT EXISTS vendors (
    vendor_id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100),
    contact_email VARCHAR(255),
    contact_phone VARCHAR(50),
    website VARCHAR(255),
    address TEXT,
    rating DECIMAL(3,2) DEFAULT 0.0,
    is_preferred BOOLEAN DEFAULT FALSE,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create quotes table
CREATE TABLE IF NOT EXISTS quotes (
    quote_id VARCHAR(255) PRIMARY KEY,
    project_id VARCHAR(255) NOT NULL,
    vendor_id VARCHAR(255) NOT NULL,
    quote_amount DECIMAL(15,2),
    currency VARCHAR(10) DEFAULT 'USD',
    valid_until DATE,
    delivery_time_days INTEGER,
    terms_conditions TEXT,
    quote_document_url VARCHAR(500),
    status VARCHAR(50) DEFAULT 'pending',
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES procurement_projects(project_id),
    FOREIGN KEY (vendor_id) REFERENCES vendors(vendor_id)
);

-- Create rfqs table
CREATE TABLE IF NOT EXISTS rfqs (
    rfq_id VARCHAR(255) PRIMARY KEY,
    project_id VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    specifications TEXT,
    requirements TEXT,
    deadline DATE,
    sent_to_vendors TEXT[], -- Array of vendor IDs
    status VARCHAR(50) DEFAULT 'draft',
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES procurement_projects(project_id)
);

-- Create approvals table
CREATE TABLE IF NOT EXISTS approvals (
    approval_id VARCHAR(255) PRIMARY KEY,
    project_id VARCHAR(255) NOT NULL,
    approval_type VARCHAR(100) NOT NULL, -- 'pmo', 'evp', 'finance', 'contracts', 'president'
    approver_name VARCHAR(255),
    approver_email VARCHAR(255),
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    comments TEXT,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES procurement_projects(project_id)
);

-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
    document_id VARCHAR(255) PRIMARY KEY,
    project_id VARCHAR(255),
    document_type VARCHAR(100),
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500),
    file_size BIGINT,
    mime_type VARCHAR(100),
    uploaded_by VARCHAR(255),
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES procurement_projects(project_id),
    FOREIGN KEY (uploaded_by) REFERENCES users(user_id)
);

-- Create document_embeddings table with vector support
CREATE TABLE IF NOT EXISTS document_embeddings (
    embedding_id SERIAL PRIMARY KEY,
    document_id VARCHAR(255) NOT NULL,
    content_chunk TEXT NOT NULL,
    embedding vector(1536), -- OpenAI text-embedding-3-small dimensions
    chunk_index INTEGER,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (document_id) REFERENCES documents(document_id)
);

-- Create index for vector similarity search
CREATE INDEX IF NOT EXISTS document_embeddings_embedding_idx 
ON document_embeddings USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Create index for document_id lookups
CREATE INDEX IF NOT EXISTS document_embeddings_document_id_idx 
ON document_embeddings(document_id);

-- Create index for chunk_index
CREATE INDEX IF NOT EXISTS document_embeddings_chunk_index_idx 
ON document_embeddings(document_id, chunk_index);

-- Create a table to store Pinecone migration metadata
CREATE TABLE IF NOT EXISTS pinecone_migration (
    id SERIAL PRIMARY KEY,
    pinecone_id VARCHAR(255) UNIQUE NOT NULL,
    local_embedding_id INTEGER,
    migrated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB,
    FOREIGN KEY (local_embedding_id) REFERENCES document_embeddings(embedding_id)
);

-- Create index for Pinecone migration lookups
CREATE INDEX IF NOT EXISTS pinecone_migration_pinecone_id_idx 
ON pinecone_migration(pinecone_id);

-- Insert some sample data for testing
INSERT INTO users (user_id, email, name, department, role) VALUES 
('test-user-1', 'test@knowmadics.com', 'Test User', 'IT', 'Manager')
ON CONFLICT (user_id) DO NOTHING;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at columns
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chat_sessions_updated_at BEFORE UPDATE ON chat_sessions 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_procurement_projects_updated_at BEFORE UPDATE ON procurement_projects 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vendors_updated_at BEFORE UPDATE ON vendors 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_quotes_updated_at BEFORE UPDATE ON quotes 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_rfqs_updated_at BEFORE UPDATE ON rfqs 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_approvals_updated_at BEFORE UPDATE ON approvals 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions to the kimi user
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO kimi;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO kimi;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO kimi;

COMMIT;
