// Database configuration and connection management for KIMI Bot
import { Pool } from 'pg';

// Database configuration
const dbConfig = {
  user: process.env.DB_USER || 'kimi',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'kimidb',
  password: process.env.DB_PASSWORD || 'kimi_password',
  port: process.env.DB_PORT || 5432,
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
};

// Create connection pool
const pool = new Pool(dbConfig);

// Test database connection
export const testConnection = async () => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();
    console.log('Database connected successfully:', result.rows[0]);
    return true;
  } catch (error) {
    console.error('Database connection failed:', error.message);
    return false;
  }
};

// User management functions
export const createUser = async (userData) => {
  const { user_id, email, name, department, role } = userData;
  const query = `
    INSERT INTO users (user_id, email, name, department, role)
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (user_id) DO UPDATE SET
      email = EXCLUDED.email,
      name = EXCLUDED.name,
      department = EXCLUDED.department,
      role = EXCLUDED.role,
      updated_at = CURRENT_TIMESTAMP
    RETURNING *;
  `;
  
  try {
    const result = await pool.query(query, [user_id, email, name, department, role]);
    return result.rows[0];
  } catch (error) {
    console.error('Error creating user:', error.message);
    throw error;
  }
};

export const getUser = async (userId) => {
  const query = 'SELECT * FROM users WHERE user_id = $1';
  try {
    const result = await pool.query(query, [userId]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Error getting user:', error.message);
    throw error;
  }
};

// Chat session management
export const createChatSession = async (sessionData) => {
  const { session_id, user_id, metadata = {} } = sessionData;
  const query = `
    INSERT INTO chat_sessions (session_id, user_id, metadata)
    VALUES ($1, $2, $3)
    ON CONFLICT (session_id) DO UPDATE SET
      updated_at = CURRENT_TIMESTAMP,
      metadata = EXCLUDED.metadata
    RETURNING *;
  `;
  
  try {
    const result = await pool.query(query, [session_id, user_id, JSON.stringify(metadata)]);
    return result.rows[0];
  } catch (error) {
    console.error('Error creating chat session:', error.message);
    throw error;
  }
};

export const getChatSession = async (sessionId) => {
  const query = 'SELECT * FROM chat_sessions WHERE session_id = $1';
  try {
    const result = await pool.query(query, [sessionId]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Error getting chat session:', error.message);
    throw error;
  }
};

// Chat message management
export const saveChatMessage = async (messageData) => {
  const { session_id, message_type, content, metadata = {} } = messageData;
  const query = `
    INSERT INTO chat_messages (session_id, message_type, content, metadata)
    VALUES ($1, $2, $3, $4)
    RETURNING *;
  `;
  
  try {
    const result = await pool.query(query, [session_id, message_type, content, JSON.stringify(metadata)]);
    return result.rows[0];
  } catch (error) {
    console.error('Error saving chat message:', error.message);
    throw error;
  }
};

export const getChatMessages = async (sessionId, limit = 50) => {
  const query = `
    SELECT * FROM chat_messages 
    WHERE session_id = $1 
    ORDER BY timestamp ASC 
    LIMIT $2;
  `;
  
  try {
    const result = await pool.query(query, [sessionId, limit]);
    return result.rows;
  } catch (error) {
    console.error('Error getting chat messages:', error.message);
    throw error;
  }
};

// Procurement project management
export const createProcurementProject = async (projectData) => {
  const {
    project_id,
    user_id,
    session_id,
    project_name,
    description,
    estimated_budget,
    project_type,
    urgency_level,
    timeline_days,
    metadata = {}
  } = projectData;
  
  const query = `
    INSERT INTO procurement_projects (
      project_id, user_id, session_id, project_name, description,
      estimated_budget, project_type, urgency_level, timeline_days, metadata
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *;
  `;
  
  try {
    const result = await pool.query(query, [
      project_id, user_id, session_id, project_name, description,
      estimated_budget, project_type, urgency_level, timeline_days, JSON.stringify(metadata)
    ]);
    return result.rows[0];
  } catch (error) {
    console.error('Error creating procurement project:', error.message);
    throw error;
  }
};

export const getProcurementProject = async (projectId) => {
  const query = 'SELECT * FROM procurement_projects WHERE project_id = $1';
  try {
    const result = await pool.query(query, [projectId]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Error getting procurement project:', error.message);
    throw error;
  }
};

export const updateProcurementProject = async (projectId, updateData) => {
  const fields = Object.keys(updateData).filter(key => updateData[key] !== undefined);
  const values = fields.map(field => updateData[field]);
  const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(', ');
  
  const query = `
    UPDATE procurement_projects 
    SET ${setClause}, updated_at = CURRENT_TIMESTAMP
    WHERE project_id = $1
    RETURNING *;
  `;
  
  try {
    const result = await pool.query(query, [projectId, ...values]);
    return result.rows[0];
  } catch (error) {
    console.error('Error updating procurement project:', error.message);
    throw error;
  }
};

// Vendor management
export const getVendors = async (category = null, isPreferred = null) => {
  let query = 'SELECT * FROM vendors WHERE 1=1';
  const params = [];
  let paramCount = 0;
  
  if (category) {
    paramCount++;
    query += ` AND category = $${paramCount}`;
    params.push(category);
  }
  
  if (isPreferred !== null) {
    paramCount++;
    query += ` AND is_preferred = $${paramCount}`;
    params.push(isPreferred);
  }
  
  query += ' ORDER BY rating DESC, name ASC';
  
  try {
    const result = await pool.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Error getting vendors:', error.message);
    throw error;
  }
};

// Quote management
export const createQuote = async (quoteData) => {
  const {
    quote_id,
    project_id,
    vendor_id,
    quote_amount,
    currency,
    valid_until,
    delivery_time_days,
    terms_conditions,
    quote_document_url,
    metadata = {}
  } = quoteData;
  
  const query = `
    INSERT INTO quotes (
      quote_id, project_id, vendor_id, quote_amount, currency,
      valid_until, delivery_time_days, terms_conditions, quote_document_url, metadata
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *;
  `;
  
  try {
    const result = await pool.query(query, [
      quote_id, project_id, vendor_id, quote_amount, currency,
      valid_until, delivery_time_days, terms_conditions, quote_document_url, JSON.stringify(metadata)
    ]);
    return result.rows[0];
  } catch (error) {
    console.error('Error creating quote:', error.message);
    throw error;
  }
};

export const getQuotesForProject = async (projectId) => {
  const query = `
    SELECT q.*, v.name as vendor_name, v.contact_email, v.contact_phone
    FROM quotes q
    JOIN vendors v ON q.vendor_id = v.vendor_id
    WHERE q.project_id = $1
    ORDER BY q.created_at DESC;
  `;
  
  try {
    const result = await pool.query(query, [projectId]);
    return result.rows;
  } catch (error) {
    console.error('Error getting quotes for project:', error.message);
    throw error;
  }
};

// RFQ management
export const createRFQ = async (rfqData) => {
  const {
    rfq_id,
    project_id,
    title,
    description,
    specifications,
    requirements,
    deadline,
    sent_to_vendors,
    metadata = {}
  } = rfqData;
  
  const query = `
    INSERT INTO rfqs (
      rfq_id, project_id, title, description, specifications,
      requirements, deadline, sent_to_vendors, metadata
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *;
  `;
  
  try {
    const result = await pool.query(query, [
      rfq_id, project_id, title, description, specifications,
      requirements, deadline, sent_to_vendors, JSON.stringify(metadata)
    ]);
    return result.rows[0];
  } catch (error) {
    console.error('Error creating RFQ:', error.message);
    throw error;
  }
};

// Approval management
export const createApproval = async (approvalData) => {
  const {
    approval_id,
    project_id,
    approval_type,
    approver_name,
    approver_email,
    status,
    comments,
    metadata = {}
  } = approvalData;
  
  const query = `
    INSERT INTO approvals (
      approval_id, project_id, approval_type, approver_name,
      approver_email, status, comments, metadata
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *;
  `;
  
  try {
    const result = await pool.query(query, [
      approval_id, project_id, approval_type, approver_name,
      approver_email, status, comments, JSON.stringify(metadata)
    ]);
    return result.rows[0];
  } catch (error) {
    console.error('Error creating approval:', error.message);
    throw error;
  }
};

export const getApprovalsForProject = async (projectId) => {
  const query = `
    SELECT * FROM approvals 
    WHERE project_id = $1 
    ORDER BY created_at ASC;
  `;
  
  try {
    const result = await pool.query(query, [projectId]);
    return result.rows;
  } catch (error) {
    console.error('Error getting approvals for project:', error.message);
    throw error;
  }
};

// Document management
export const saveDocument = async (documentData) => {
  const {
    document_id,
    project_id,
    document_type,
    file_name,
    file_path,
    file_size,
    mime_type,
    uploaded_by,
    metadata = {}
  } = documentData;
  
  const query = `
    INSERT INTO documents (
      document_id, project_id, document_type, file_name, file_path,
      file_size, mime_type, uploaded_by, metadata
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *;
  `;
  
  try {
    const result = await pool.query(query, [
      document_id, project_id, document_type, file_name, file_path,
      file_size, mime_type, uploaded_by, JSON.stringify(metadata)
    ]);
    return result.rows[0];
  } catch (error) {
    console.error('Error saving document:', error.message);
    throw error;
  }
};

// Vector embeddings for semantic search
export const saveDocumentEmbedding = async (embeddingData) => {
  const {
    document_id,
    content_chunk,
    embedding,
    chunk_index,
    metadata = {}
  } = embeddingData;
  
  const query = `
    INSERT INTO document_embeddings (
      document_id, content_chunk, embedding, chunk_index, metadata
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *;
  `;
  
  try {
    const result = await pool.query(query, [
      document_id, content_chunk, embedding, chunk_index, JSON.stringify(metadata)
    ]);
    return result.rows[0];
  } catch (error) {
    console.error('Error saving document embedding:', error.message);
    throw error;
  }
};

export const searchSimilarDocuments = async (queryEmbedding, limit = 5, threshold = 0.7) => {
  const query = `
    SELECT de.*, d.file_name, d.document_type, d.project_id
    FROM document_embeddings de
    JOIN documents d ON de.document_id = d.document_id
    WHERE de.embedding <-> $1 < $2
    ORDER BY de.embedding <-> $1
    LIMIT $3;
  `;
  
  try {
    const result = await pool.query(query, [queryEmbedding, threshold, limit]);
    return result.rows;
  } catch (error) {
    console.error('Error searching similar documents:', error.message);
    throw error;
  }
};

// Close the pool when the application shuts down
export const closePool = async () => {
  try {
    await pool.end();
    console.log('Database pool closed');
  } catch (error) {
    console.error('Error closing database pool:', error.message);
  }
};

export default pool;
