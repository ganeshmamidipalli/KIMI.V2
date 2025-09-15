// pages/api/session.js
import memoryManager from "../../lib/memoryManager.js";

export default async function handler(req, res) {
  const { method } = req;

  if (method === 'POST') {
    const { action, sessionId } = req.body;

    try {
      switch (action) {
        case 'clear':
          if (!sessionId) {
            return res.status(400).json({ error: 'Session ID is required' });
          }
          const cleared = memoryManager.clearSession(sessionId);
          return res.json({ 
            success: cleared, 
            message: cleared ? 'Session cleared successfully' : 'Session not found' 
          });
        
        case 'info':
          if (!sessionId) {
            return res.status(400).json({ error: 'Session ID is required' });
          }
          const info = memoryManager.getSessionInfo(sessionId);
          return res.json({ info });
        
        case 'stats':
          const stats = memoryManager.getStats();
          return res.json({ stats });
        
        case 'list':
          const sessions = memoryManager.getAllSessions();
          return res.json({ sessions });
        
        default:
          return res.status(400).json({ error: 'Invalid action' });
      }
    } catch (error) {
      console.error('Session management error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  if (method === 'GET') {
    // Get basic stats
    try {
      const stats = memoryManager.getStats();
      return res.json({ stats });
    } catch (error) {
      console.error('Stats error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}