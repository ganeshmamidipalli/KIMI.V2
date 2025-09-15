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
    // Get user's chat sessions
    try {
      const client = await pool.connect();
      
      try {
        const query = `
          SELECT 
            cs.session_id,
            cs.created_at,
            cs.updated_at,
            cs.metadata,
            COUNT(cm.message_id) as message_count,
            MAX(cm.timestamp) as last_message_time
          FROM chat_sessions cs
          LEFT JOIN chat_messages cm ON cs.session_id = cm.session_id
          WHERE cs.user_id = $1
          GROUP BY cs.session_id, cs.created_at, cs.updated_at, cs.metadata
          ORDER BY cs.updated_at DESC
          LIMIT 50
        `;
        
        const result = await client.query(query, [req.user.userId]);
        
        const sessions = result.rows.map(row => ({
          sessionId: row.session_id,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          messageCount: parseInt(row.message_count),
          lastMessageTime: row.last_message_time,
          metadata: JSON.parse(row.metadata || '{}')
        }));

        res.status(200).json({ sessions });

      } finally {
        client.release();
      }

    } catch (error) {
      console.error('Error fetching chat sessions:', error);
      res.status(500).json({ error: 'Internal server error' });
    }

  } else if (req.method === 'POST') {
    // Create a new chat session
    try {
      const { sessionId, metadata = {} } = req.body;

      if (!sessionId) {
        return res.status(400).json({ error: 'Session ID is required' });
      }

      const client = await pool.connect();
      
      try {
        // Create or update chat session
        const sessionQuery = `
          INSERT INTO chat_sessions (session_id, user_id, metadata)
          VALUES ($1, $2, $3)
          ON CONFLICT (session_id) DO UPDATE SET
            updated_at = CURRENT_TIMESTAMP,
            metadata = EXCLUDED.metadata
          RETURNING *
        `;
        
        const sessionResult = await client.query(sessionQuery, [
          sessionId,
          req.user.userId,
          JSON.stringify(metadata)
        ]);

        res.status(200).json({ 
          success: true,
          session: sessionResult.rows[0]
        });

      } finally {
        client.release();
      }

    } catch (error) {
      console.error('Error creating chat session:', error);
      res.status(500).json({ error: 'Internal server error' });
    }

  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}

export default requireAuth(handler);
