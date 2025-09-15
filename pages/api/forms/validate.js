// API endpoint for validating form steps and managing thread state
import { Pool } from 'pg';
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

// Form validation rules for each step
const validationRules = {
  need: {
    required: ['need_summary', 'category', 'quantity', 'budget_total', 'pop_start', 'pop_end'],
    optional: ['description', 'urgency', 'compliance_requirements']
  },
  options: {
    required: ['vendors'],
    optional: ['sole_source_justification', 'vendor_preferences']
  },
  pricing: {
    required: ['pricing_method'],
    optional: ['quotes', 'rfq_details', 'negotiation_notes']
  },
  evaluate: {
    required: ['recommended_vendor', 'expected_total_cost', 'selection_rationale'],
    optional: ['comparison_table', 'risk_assessment', 'alternatives_considered']
  },
  approve: {
    required: ['approvals'],
    optional: ['approval_notes', 'escalation_reason']
  }
};

// Check if all required fields are present
function validateStep(step, data) {
  const rules = validationRules[step];
  if (!rules) {
    return { valid: false, missing: ['Invalid step'] };
  }

  const missing = rules.required.filter(field => {
    const value = data[field];
    return !value || (typeof value === 'string' && value.trim() === '') || 
           (Array.isArray(value) && value.length === 0);
  });

  return {
    valid: missing.length === 0,
    missing,
    optional: rules.optional
  };
}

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
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { threadId, step, data } = req.body;

    if (!threadId || !step || !data) {
      return res.status(400).json({ 
        error: 'Missing required fields: threadId, step, data' 
      });
    }

    // Validate the step data
    const validation = validateStep(step, data);
    
    if (!validation.valid) {
      return res.status(200).json({
        ok: false,
        missing: validation.missing,
        optional: validation.optional,
        state: data
      });
    }

    // Get or create thread state
    const client = await pool.connect();
    
    try {
      // Get existing thread state
      const getQuery = 'SELECT state FROM thread_states WHERE thread_id = $1';
      const getResult = await client.query(getQuery, [threadId]);
      
      let currentState = {};
      if (getResult.rows.length > 0) {
        currentState = getResult.rows[0].state || {};
      }

      // Update state with new data
      const updatedState = {
        ...currentState,
        ...data,
        lastUpdated: new Date().toISOString(),
        completedSteps: [...(currentState.completedSteps || []), step]
      };

      // Save updated state
      const upsertQuery = `
        INSERT INTO thread_states (thread_id, state, created_at, updated_at)
        VALUES ($1, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT (thread_id) 
        DO UPDATE SET 
          state = EXCLUDED.state,
          updated_at = CURRENT_TIMESTAMP
        RETURNING state
      `;
      
      const result = await client.query(upsertQuery, [
        threadId, 
        JSON.stringify(updatedState)
      ]);

      // Check if we can generate final document
      const gates = checkGates(updatedState);

      // Determine next step
      const stepOrder = ['need', 'options', 'pricing', 'evaluate', 'approve'];
      const currentIndex = stepOrder.indexOf(step);
      const nextStep = currentIndex < stepOrder.length - 1 ? stepOrder[currentIndex + 1] : null;

      res.status(200).json({
        ok: true,
        nextStep,
        state: updatedState,
        canGenerate: gates.canGenerate,
        missingGates: gates.missing,
        gates: gates.gates
      });

    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Form validation error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      details: error.message 
    });
  }
}
