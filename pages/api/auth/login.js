import { Pool } from 'pg';
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Database configuration
const dbConfig = {
  user: process.env.DB_USER || 'kimi',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'kimidb',
  password: process.env.DB_PASSWORD || 'kimi_password',
  port: process.env.DB_PORT || 5432,
};

const pool = new Pool(dbConfig);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Get user from database
    const client = await pool.connect();
    
    try {
      const userQuery = 'SELECT * FROM users WHERE email = $1';
      const result = await client.query(userQuery, [email]);
      
      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const user = result.rows[0];

      // Check if user has a password (for existing users without passwords)
      if (!user.password_hash) {
        return res.status(401).json({ 
          error: 'Account not set up. Please register first.',
          needsRegistration: true 
        });
      }

      // Verify password
      const isValidPassword = await bcryptjs.compare(password, user.password_hash);
      
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Generate JWT token
      const token = jwt.sign(
        { 
          userId: user.user_id, 
          email: user.email,
          name: user.name,
          department: user.department,
          role: user.role
        },
        'kimi-secret-key', // Use hardcoded secret for now
        { expiresIn: '7d' }
      );

      // Update last login
      await client.query(
        'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE user_id = $1',
        [user.user_id]
      );

      res.status(200).json({
        success: true,
        token,
        user: {
          userId: user.user_id,
          email: user.email,
          name: user.name,
          department: user.department,
          role: user.role
        }
      });

    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
