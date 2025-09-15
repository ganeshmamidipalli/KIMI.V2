-- KIMI Bot Database Schema
-- PostgreSQL database for user chat storage and vector embeddings

-- Users table for storing user information
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255),
    name VARCHAR(255),
    department VARCHAR(100),
    role VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Chat sessions table
CREATE TABLE IF NOT EXISTS chat_sessions (
    id SERIAL PRIMARY KEY,
    session_id VARCHAR(255) UNIQUE NOT NULL,
    user_id VARCHAR(255) REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) DEFAULT 'active',
    metadata JSONB
);

-- Chat messages table
CREATE TABLE IF NOT EXISTS chat_messages (
    id SERIAL PRIMARY KEY,
    session_id VARCHAR(255) REFERENCES chat_sessions(session_id),
    message_type VARCHAR(20) NOT NULL, -- 'user' or 'assistant'
    content TEXT NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB
);

-- Procurement projects table
CREATE TABLE IF NOT EXISTS procurement_projects (
    id SERIAL PRIMARY KEY,
    project_id VARCHAR(255) UNIQUE NOT NULL,
    user_id VARCHAR(255) REFERENCES users(user_id),
    session_id VARCHAR(255) REFERENCES chat_sessions(session_id),
    project_name VARCHAR(255) NOT NULL,
    description TEXT,
    estimated_budget DECIMAL(15,2),
    actual_budget DECIMAL(15,2),
    project_type VARCHAR(100), -- 'direct_spending', 'indirect_spending', 'subcontract'
    urgency_level VARCHAR(50), -- 'low', 'medium', 'high', 'critical'
    status VARCHAR(50) DEFAULT 'initiated', -- 'initiated', 'sourcing', 'quotes', 'evaluation', 'approval', 'completed'
    timeline_days INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB
);

-- Vendors table
CREATE TABLE IF NOT EXISTS vendors (
    id SERIAL PRIMARY KEY,
    vendor_id VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    contact_email VARCHAR(255),
    contact_phone VARCHAR(20),
    website VARCHAR(255),
    category VARCHAR(100),
    rating DECIMAL(3,2),
    is_preferred BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB
);

-- Quotes table
CREATE TABLE IF NOT EXISTS quotes (
    id SERIAL PRIMARY KEY,
    quote_id VARCHAR(255) UNIQUE NOT NULL,
    project_id VARCHAR(255) REFERENCES procurement_projects(project_id),
    vendor_id VARCHAR(255) REFERENCES vendors(vendor_id),
    quote_amount DECIMAL(15,2),
    currency VARCHAR(3) DEFAULT 'USD',
    valid_until DATE,
    delivery_time_days INTEGER,
    terms_conditions TEXT,
    quote_document_url VARCHAR(500),
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'accepted', 'rejected', 'expired'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB
);

-- RFQ (Request for Quote) table
CREATE TABLE IF NOT EXISTS rfqs (
    id SERIAL PRIMARY KEY,
    rfq_id VARCHAR(255) UNIQUE NOT NULL,
    project_id VARCHAR(255) REFERENCES procurement_projects(project_id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    specifications TEXT,
    requirements TEXT,
    deadline DATE,
    status VARCHAR(50) DEFAULT 'draft', -- 'draft', 'sent', 'responses_received', 'closed'
    sent_to_vendors TEXT[], -- Array of vendor IDs
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB
);

-- Approvals table
CREATE TABLE IF NOT EXISTS approvals (
    id SERIAL PRIMARY KEY,
    approval_id VARCHAR(255) UNIQUE NOT NULL,
    project_id VARCHAR(255) REFERENCES procurement_projects(project_id),
    approval_type VARCHAR(50) NOT NULL, -- 'pmo', 'evp', 'finance', 'contracts', 'president'
    approver_name VARCHAR(255),
    approver_email VARCHAR(255),
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'delegated'
    comments TEXT,
    approved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB
);

-- Documents table
CREATE TABLE IF NOT EXISTS documents (
    id SERIAL PRIMARY KEY,
    document_id VARCHAR(255) UNIQUE NOT NULL,
    project_id VARCHAR(255) REFERENCES procurement_projects(project_id),
    document_type VARCHAR(100) NOT NULL, -- 'specification', 'quote', 'contract', 'approval', 'rfq'
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500),
    file_size BIGINT,
    mime_type VARCHAR(100),
    uploaded_by VARCHAR(255) REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB
);

-- Vector embeddings table for semantic search
CREATE TABLE IF NOT EXISTS document_embeddings (
    id SERIAL PRIMARY KEY,
    document_id VARCHAR(255) REFERENCES documents(document_id),
    content_chunk TEXT NOT NULL,
    embedding VECTOR(1536), -- OpenAI embedding dimension
    chunk_index INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_procurement_projects_user_id ON procurement_projects(user_id);
CREATE INDEX IF NOT EXISTS idx_procurement_projects_status ON procurement_projects(status);
CREATE INDEX IF NOT EXISTS idx_quotes_project_id ON quotes(project_id);
CREATE INDEX IF NOT EXISTS idx_quotes_vendor_id ON quotes(vendor_id);
CREATE INDEX IF NOT EXISTS idx_rfqs_project_id ON rfqs(project_id);
CREATE INDEX IF NOT EXISTS idx_approvals_project_id ON approvals(project_id);
CREATE INDEX IF NOT EXISTS idx_documents_project_id ON documents(project_id);
CREATE INDEX IF NOT EXISTS idx_document_embeddings_document_id ON document_embeddings(document_id);

-- Create vector similarity search index (requires pgvector extension)
-- CREATE INDEX IF NOT EXISTS idx_document_embeddings_vector ON document_embeddings USING ivfflat (embedding vector_cosine_ops);

-- Insert sample data
INSERT INTO users (user_id, email, name, department, role) VALUES 
('kmi_user_001', 'john.doe@knowmadics.com', 'John Doe', 'Engineering', 'Project Manager'),
('kmi_user_002', 'jane.smith@knowmadics.com', 'Jane Smith', 'Finance', 'Financial Analyst'),
('kmi_user_003', 'mike.johnson@knowmadics.com', 'Mike Johnson', 'Operations', 'Operations Manager')
ON CONFLICT (user_id) DO NOTHING;

-- Insert sample vendors
INSERT INTO vendors (vendor_id, name, contact_email, contact_phone, website, category, rating, is_preferred) VALUES 
('vendor_001', 'TechSupply Inc', 'sales@techsupply.com', '+1-555-0101', 'https://techsupply.com', 'Technology', 4.5, true),
('vendor_002', 'Global Equipment Co', 'info@globalequip.com', '+1-555-0102', 'https://globalequip.com', 'Equipment', 4.2, false),
('vendor_003', 'Software Solutions Ltd', 'contact@softwaresol.com', '+1-555-0103', 'https://softwaresol.com', 'Software', 4.8, true)
ON CONFLICT (vendor_id) DO NOTHING;
