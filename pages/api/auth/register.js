import { Pool } from 'pg';
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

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
    const { email, password, name, department, role } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ 
        error: 'Email, password, and name are required' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Validate password strength
    if (password.length < 6) {
      return res.status(400).json({ 
        error: 'Password must be at least 6 characters long' 
      });
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcryptjs.hash(password, saltRounds);

    // Generate user ID
    const userId = uuidv4();

    const client = await pool.connect();
    
    try {
      // Check if user already exists
      const existingUserQuery = 'SELECT user_id FROM users WHERE email = $1';
      const existingResult = await client.query(existingUserQuery, [email]);
      
      if (existingResult.rows.length > 0) {
        // Update existing user with password
        const updateQuery = `
          UPDATE users 
          SET password_hash = $1, name = $2, department = $3, role = $4, updated_at = CURRENT_TIMESTAMP
          WHERE email = $5
          RETURNING user_id, email, name, department, role
        `;
        
        const updateResult = await client.query(updateQuery, [
          passwordHash, name, department || null, role || 'user', email
        ]);

        const user = updateResult.rows[0];

        // Generate JWT token
        const token = jwt.sign(
          { 
            userId: user.user_id, 
            email: user.email,
            name: user.name,
            department: user.department,
            role: user.role
          },
          process.env.JWT_SECRET || 'kimi-secret-key',
          { expiresIn: '7d' }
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
          },
          message: 'Account updated successfully'
        });

      } else {
        // Create new user
        const insertQuery = `
          INSERT INTO users (user_id, email, password_hash, name, department, role)
          VALUES ($1, $2, $3, $4, $5, $6)
          RETURNING user_id, email, name, department, role
        `;
        
        const insertResult = await client.query(insertQuery, [
          userId, email, passwordHash, name, department || null, role || 'user'
        ]);

        const user = insertResult.rows[0];

        // Generate JWT token
        const token = jwt.sign(
          { 
            userId: user.user_id, 
            email: user.email,
            name: user.name,
            department: user.department,
            role: user.role
          },
          process.env.JWT_SECRET || 'kimi-secret-key',
          { expiresIn: '7d' }
        );

        res.status(201).json({
          success: true,
          token,
          user: {
            userId: user.user_id,
            email: user.email,
            name: user.name,
            department: user.department,
            role: user.role
          },
          message: 'Account created successfully'
        });
      }

    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
