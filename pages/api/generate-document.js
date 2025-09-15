// pages/api/generate-document.js - Document generation API endpoint
import { documentGenerator } from '../../lib/documentGenerator.js';
import { requireAuth } from '../../lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { flowData, userData } = req.body;

    if (!flowData) {
      return res.status(400).json({ error: 'Flow data is required' });
    }

    // Generate the document
    const result = await documentGenerator.generateSupplierAgreement(flowData, userData);

    if (result.success) {
      res.status(200).json({
        success: true,
        document: result.document,
        metadata: result.metadata
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    console.error('Document generation error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}
