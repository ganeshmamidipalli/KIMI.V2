import { Pool } from 'pg';
import { requireAuth } from '../../../lib/auth';

// Database configuration
const dbConfig = {
  user: process.env.DB_USER || 'kimi',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'kimidb',
  password: process.env.DB_PASSWORD || 'kimi_password',
  port: process.env.DB_PORT || 5432,
};

const pool = new Pool(dbConfig);

async function handler(req, res) {
  if (req.method === 'GET') {
    // Get messages for a specific chat session
    try {
      const { sessionId } = req.query;

      if (!sessionId) {
        return res.status(400).json({ error: 'Session ID is required' });
      }

      const client = await pool.connect();
      
      try {
        // First verify the session belongs to the user
        const sessionQuery = `
          SELECT session_id FROM chat_sessions 
          WHERE session_id = $1 AND user_id = $2
        `;
        
        const sessionResult = await client.query(sessionQuery, [sessionId, req.user.userId]);
        
        if (sessionResult.rows.length === 0) {
          return res.status(404).json({ error: 'Chat session not found' });
        }

        // Get messages for the session
        const messagesQuery = `
          SELECT 
            message_id,
            message_type,
            content,
            metadata,
            timestamp
          FROM chat_messages 
          WHERE session_id = $1 
          ORDER BY timestamp ASC
          LIMIT 100
        `;
        
        const messagesResult = await client.query(messagesQuery, [sessionId]);
        
        const messages = messagesResult.rows.map(row => ({
          messageId: row.message_id,
          type: row.message_type,
          content: row.content,
          metadata: JSON.parse(row.metadata || '{}'),
          timestamp: row.timestamp
        }));

        res.status(200).json({ messages });

      } finally {
        client.release();
      }

    } catch (error) {
      console.error('Error fetching messages:', error);
      res.status(500).json({ error: 'Internal server error' });
    }

  } else if (req.method === 'POST') {
    // Save a new message to a chat session
    try {
      const { sessionId, messageType, content, metadata = {} } = req.body;

      if (!sessionId || !messageType || !content) {
        return res.status(400).json({ 
          error: 'Session ID, message type, and content are required' 
        });
      }

      const client = await pool.connect();
      
      try {
        // Verify the session belongs to the user
        const sessionQuery = `
          SELECT session_id FROM chat_sessions 
          WHERE session_id = $1 AND user_id = $2
        `;
        
        const sessionResult = await client.query(sessionQuery, [sessionId, req.user.userId]);
        
        if (sessionResult.rows.length === 0) {
          return res.status(404).json({ error: 'Chat session not found' });
        }

        // Insert the message
        const messageQuery = `
          INSERT INTO chat_messages (session_id, message_type, content, metadata)
          VALUES ($1, $2, $3, $4)
          RETURNING *
        `;
        
        const messageResult = await client.query(messageQuery, [
          sessionId,
          messageType,
          content,
          JSON.stringify(metadata)
        ]);

        // Update session's last activity
        await client.query(
          'UPDATE chat_sessions SET updated_at = CURRENT_TIMESTAMP WHERE session_id = $1',
          [sessionId]
        );

        res.status(200).json({ 
          success: true,
          message: messageResult.rows[0]
        });

      } finally {
        client.release();
      }

    } catch (error) {
      console.error('Error saving message:', error);
      res.status(500).json({ error: 'Internal server error' });
    }

  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}

export default requireAuth(handler);
