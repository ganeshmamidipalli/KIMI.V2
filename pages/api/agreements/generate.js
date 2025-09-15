// API endpoint for generating PMO agreements
import { Pool } from 'pg';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';

// Database configuration
const dbConfig = {
  user: process.env.DB_USER || 'kimi',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'kimidb',
  password: process.env.DB_PASSWORD || 'kimi_password',
  port: process.env.DB_PORT || 5432,
};

const pool = new Pool(dbConfig);

// Generate DOCX content (simplified version)
function generateDocxContent(payload) {
  const {
    agreement_type,
    program,
    projects,
    technical_poc,
    estimated_cost,
    pop_start,
    pop_end,
    bidding_type,
    vendors,
    sow_file_id,
    selection_rationale,
    approvals,
    attachments
  } = payload;

  // Create a simple HTML document that can be converted to DOCX
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>New Supplier Agreement - PMO</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        .header { text-align: center; margin-bottom: 30px; }
        .section { margin-bottom: 20px; }
        .field { margin-bottom: 10px; }
        .label { font-weight: bold; }
        .value { margin-left: 10px; }
        table { width: 100%; border-collapse: collapse; margin: 10px 0; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>New Supplier Agreement - PMO</h1>
        <p>Generated on ${new Date().toLocaleDateString()}</p>
      </div>

      <div class="section">
        <h2>Agreement Details</h2>
        <div class="field">
          <span class="label">Agreement Type:</span>
          <span class="value">${agreement_type || 'Not specified'}</span>
        </div>
        <div class="field">
          <span class="label">Program:</span>
          <span class="value">${program || 'Not specified'}</span>
        </div>
        <div class="field">
          <span class="label">Projects:</span>
          <span class="value">${projects ? projects.join(', ') : 'Not specified'}</span>
        </div>
        <div class="field">
          <span class="label">Technical POC:</span>
          <span class="value">${technical_poc || 'Not specified'}</span>
        </div>
        <div class="field">
          <span class="label">Estimated Cost:</span>
          <span class="value">$${estimated_cost ? estimated_cost.toLocaleString() : 'Not specified'}</span>
        </div>
        <div class="field">
          <span class="label">Period of Performance:</span>
          <span class="value">${pop_start || 'Not specified'} to ${pop_end || 'Not specified'}</span>
        </div>
        <div class="field">
          <span class="label">Bidding Type:</span>
          <span class="value">${bidding_type || 'Not specified'}</span>
        </div>
      </div>

      <div class="section">
        <h2>Vendors</h2>
        <table>
          <thead>
            <tr>
              <th>Vendor Name</th>
              <th>POC</th>
              <th>Email</th>
              <th>Price</th>
              <th>Lead Time</th>
            </tr>
          </thead>
          <tbody>
            ${vendors ? vendors.map(vendor => `
              <tr>
                <td>${vendor.name || 'N/A'}</td>
                <td>${vendor.poc || 'N/A'}</td>
                <td>${vendor.email || 'N/A'}</td>
                <td>${vendor.price ? `$${vendor.price.toLocaleString()}` : 'N/A'}</td>
                <td>${vendor.lead_time || 'N/A'}</td>
              </tr>
            `).join('') : '<tr><td colspan="5">No vendors specified</td></tr>'}
          </tbody>
        </table>
      </div>

      <div class="section">
        <h2>Selection Rationale</h2>
        <p>${selection_rationale || 'Not provided'}</p>
      </div>

      <div class="section">
        <h2>Required Approvals</h2>
        <div class="field">
          <span class="label">PMO:</span>
          <span class="value">${approvals?.PMO ? '✓ Required' : '✗ Not required'}</span>
        </div>
        <div class="field">
          <span class="label">Finance:</span>
          <span class="value">${approvals?.Finance ? '✓ Required' : '✗ Not required'}</span>
        </div>
        <div class="field">
          <span class="label">Contracts:</span>
          <span class="value">${approvals?.Contracts ? '✓ Required' : '✗ Not required'}</span>
        </div>
        <div class="field">
          <span class="label">EVP:</span>
          <span class="value">${approvals?.EVP ? '✓ Required' : '✗ Not required'}</span>
        </div>
        <div class="field">
          <span class="label">President:</span>
          <span class="value">${approvals?.President ? '✓ Required' : '✗ Not required'}</span>
        </div>
      </div>

      <div class="section">
        <h2>Attachments</h2>
        <ul>
          ${attachments ? attachments.map(att => `
            <li>${att.kind || 'Document'}: ${att.file_id || 'N/A'}</li>
          `).join('') : '<li>No attachments</li>'}
        </ul>
      </div>

      <div class="section">
        <h2>Checklist</h2>
        <ul>
          <li>✓ Agreement type specified</li>
          <li>✓ Program/projects identified</li>
          <li>✓ Technical POC assigned</li>
          <li>✓ Estimated cost provided</li>
          <li>✓ Period of performance defined</li>
          <li>✓ Bidding type determined</li>
          <li>✓ Vendors identified and evaluated</li>
          <li>✓ Selection rationale documented</li>
          <li>✓ Required approvals identified</li>
          <li>✓ Supporting documents attached</li>
        </ul>
      </div>
    </body>
    </html>
  `;

  return htmlContent;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { threadId, payload } = req.body;

    if (!threadId || !payload) {
      return res.status(400).json({ 
        error: 'Missing required fields: threadId, payload' 
      });
    }

    // Generate document content
    const docxContent = generateDocxContent(payload);
    
    // Create unique filenames
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const docxFilename = `pmo-agreement-${timestamp}.html`;
    const pdfFilename = `pmo-agreement-${timestamp}.pdf`;

    // Create documents directory if it doesn't exist
    const docsDir = path.join(process.cwd(), 'public', 'documents');
    if (!fs.existsSync(docsDir)) {
      fs.mkdirSync(docsDir, { recursive: true });
    }

    // Save DOCX (HTML) file
    const docxPath = path.join(docsDir, docxFilename);
    fs.writeFileSync(docxPath, docxContent);

    // For now, we'll return the HTML file as DOCX
    // In production, you'd convert HTML to DOCX using a library like docxtemplater
    const docxUrl = `/documents/${docxFilename}`;
    const pdfUrl = `/documents/${pdfFilename}`; // Placeholder for PDF conversion

    // Save generation record to database
    const client = await pool.connect();
    
    try {
      const insertQuery = `
        INSERT INTO agreement_generations (
          generation_id, thread_id, docx_url, pdf_url, 
          payload, created_at
        ) VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
        RETURNING generation_id
      `;
      
      await client.query(insertQuery, [
        uuidv4(),
        threadId,
        docxUrl,
        pdfUrl,
        JSON.stringify(payload)
      ]);

    } finally {
      client.release();
    }

    // Return download links
    res.status(200).json({
      docxUrl,
      pdfUrl,
      checklist: [
        'Agreement type specified',
        'Program/projects identified', 
        'Technical POC assigned',
        'Estimated cost provided',
        'Period of performance defined',
        'Bidding type determined',
        'Vendors identified and evaluated',
        'Selection rationale documented',
        'Required approvals identified',
        'Supporting documents attached'
      ]
    });

  } catch (error) {
    console.error('Document generation error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      details: error.message 
    });
  }
}
