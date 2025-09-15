// API endpoint for checking if agreement can be generated
import { Pool } from 'pg';

// Database configuration
const dbConfig = {
  user: process.env.DB_USER || 'kimi',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'kimidb',
  password: process.env.DB_PASSWORD || 'kimi_password',
  port: process.env.DB_PORT || 5432,
};

const pool = new Pool(dbConfig);

// Check if thread can generate final document
function checkGates(threadState) {
  const gates = {
    need: !!(threadState.need_summary && threadState.category && 
             threadState.quantity && threadState.budget_total && 
             threadState.pop_start && threadState.pop_end),
    
    competition: !!(threadState.vendors && threadState.vendors.length >= 3) || 
                 !!threadState.sole_source_justification,
    
    pricing: !!(threadState.pricing_method && 
                (threadState.quotes || threadState.rfq_details)),
    
    evaluation: !!(threadState.recommended_vendor && 
                   threadState.expected_total_cost && 
                   threadState.selection_rationale),
    
    approvals: !!(threadState.approvals && threadState.approvals.length > 0),
    
    sow: threadState.route === 'subcontract' ? !!threadState.sow_file_id : true
  };

  const canGenerate = Object.values(gates).every(Boolean);
  const missing = Object.entries(gates)
    .filter(([_, ok]) => !ok)
    .map(([key]) => key);

  return { canGenerate, missing, gates };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { threadId } = req.query;

    if (!threadId) {
      return res.status(400).json({ 
        error: 'Missing required parameter: threadId' 
      });
    }

    // Get thread state
    const client = await pool.connect();
    
    try {
      const query = 'SELECT state FROM thread_states WHERE thread_id = $1';
      const result = await client.query(query, [threadId]);
      
      if (result.rows.length === 0) {
        return res.status(404).json({ 
          error: 'Thread not found',
          canGenerate: false,
          missing: ['Thread not found'],
          gates: {}
        });
      }

      const threadState = result.rows[0].state || {};
      const gates = checkGates(threadState);

      res.status(200).json({
        canGenerate: gates.canGenerate,
        missing: gates.missing,
        gates: gates.gates,
        state: threadState
      });

    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Eligibility check error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      details: error.message 
    });
  }
}
