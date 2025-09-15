// pages/api/onboarding.js
import { v4 as uuidv4 } from 'uuid';
import {
  createUser,
  createChatSession,
  createProcurementProject,
  getUser,
  getChatSession,
} from '../../lib/database.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      user = {},
      sessionId,
      project_name,
      estimated_budget,
      timeframe, // ISO date string or number of days
      project_type = null,
      urgency_level = null,
    } = req.body || {};

    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' });
    }
    if (!project_name || !estimated_budget || !timeframe) {
      return res.status(400).json({ error: 'project_name, estimated_budget, and timeframe are required' });
    }

    // Resolve user_id
    let user_id = user?.user_id;
    if (!user_id) {
      if (user?.email) user_id = user.email.toLowerCase();
      else user_id = `anon_${sessionId}`;
    }

    // Upsert user
    const userPayload = {
      user_id,
      email: user?.email || null,
      name: user?.name || null,
      department: user?.department || null,
      role: user?.role || null,
    };
    await createUser(userPayload);

    // Ensure chat session exists
    let session = await getChatSession(sessionId);
    if (!session) {
      session = await createChatSession({ session_id: sessionId, user_id, metadata: { onboarding: true } });
    }

    // Create procurement project
    const project_id = uuidv4();

    const project = await createProcurementProject({
      project_id,
      user_id,
      session_id: sessionId,
      project_name,
      description: null,
      estimated_budget,
      project_type,
      urgency_level,
      timeline_days: null,
      metadata: { timeframe },
    });

    return res.status(200).json({
      user: userPayload,
      session,
      project,
    });
  } catch (error) {
    console.error('Onboarding error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

