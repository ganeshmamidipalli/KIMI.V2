#!/usr/bin/env node
// scripts/testFileUpload.js - Test File Upload Functionality

import fs from 'fs';
import path from 'path';
import FormData from 'form-data';
import fetch from 'node-fetch';

class FileUploadTester {
  constructor() {
    this.baseUrl = 'http://localhost:3000';
  }

  async testFileUpload(filePath, expectedType) {
    console.log(`\n🧪 Testing file upload: ${path.basename(filePath)}`);
    console.log('=' .repeat(50));

    try {
      // Check if file exists
      if (!fs.existsSync(filePath)) {
        console.log(`❌ File not found: ${filePath}`);
        return false;
      }

      // Create form data
      const formData = new FormData();
      formData.append('file', fs.createReadStream(filePath));

      console.log(`📤 Uploading file...`);
      const startTime = Date.now();

      const response = await fetch(`${this.baseUrl}/api/upload`, {
        method: 'POST',
        body: formData,
      });

      const endTime = Date.now();
      const duration = endTime - startTime;

      if (!response.ok) {
        const errorText = await response.text();
        console.log(`❌ Upload failed: ${response.status} ${response.statusText}`);
        console.log(`   Error: ${errorText}`);
        return false;
      }

      const result = await response.json();
      
      console.log(`✅ Upload successful!`);
      console.log(`   File: ${result.fileName}`);
      console.log(`   Text Length: ${result.textLength} characters`);
      console.log(`   Pages: ${result.pages}`);
      console.log(`   Duration: ${duration}ms`);
      
      return true;

    } catch (error) {
      console.log(`❌ Upload error: ${error.message}`);
      return false;
    }
  }

  async testChatWithUploadedFile() {
    console.log(`\n💬 Testing chat with uploaded file`);
    console.log('=' .repeat(50));

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: "What documents have been uploaded recently?",
          sessionId: 'test-session'
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      console.log(`✅ Chat response received`);
      console.log(`📊 Context used: ${data.context_used || 0} items`);
      console.log(`💬 Response preview: ${data.reply.substring(0, 200)}...`);
      
      return true;

    } catch (error) {
      console.log(`❌ Chat test failed: ${error.message}`);
      return false;
    }
  }

  async runAllTests() {
    console.log('🚀 Starting File Upload Tests');
    console.log('=' .repeat(60));

    const testFiles = [
      {
        path: 'knowmadics_procurement_quotes/quote_1_MicrosoftGovernmentSolutions.pdf',
        type: 'PDF'
      },
      {
        path: 'test/sample.txt',
        type: 'Text'
      }
    ];

    // Create a sample text file for testing
    const sampleTextPath = 'test/sample.txt';
    if (!fs.existsSync('test')) {
      fs.mkdirSync('test');
    }
    
    if (!fs.existsSync(sampleTextPath)) {
      const sampleText = `Sample Document for Testing

This is a test document to verify file upload functionality.

Key Features:
- PDF processing
- Word document processing  
- Text file processing
- Image OCR processing
- RAG integration

The system should be able to extract text from this document and make it searchable through the chatbot interface.

Test completed successfully!`;
      
      fs.writeFileSync(sampleTextPath, sampleText);
      console.log(`📝 Created sample text file: ${sampleTextPath}`);
    }

    const results = [];
    
    // Test file uploads
    for (const testFile of testFiles) {
      if (fs.existsSync(testFile.path)) {
        const success = await this.testFileUpload(testFile.path, testFile.type);
        results.push({
          file: path.basename(testFile.path),
          type: testFile.type,
          success
        });
        
        // Wait between uploads
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    // Test chat functionality
    const chatSuccess = await this.testChatWithUploadedFile();

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 UPLOAD TEST SUMMARY');
    console.log('='.repeat(60));
    
    const successful = results.filter(r => r.success).length;
    const total = results.length;
    
    console.log(`✅ Successful uploads: ${successful}/${total}`);
    console.log(`💬 Chat functionality: ${chatSuccess ? 'Working' : 'Failed'}`);
    
    console.log('\n📋 Detailed Results:');
    results.forEach((result, index) => {
      const status = result.success ? '✅' : '❌';
      console.log(`   ${index + 1}. ${status} ${result.file} (${result.type})`);
    });

    return {
      uploads: results,
      chat: chatSuccess,
      overall: successful === total && chatSuccess
    };
  }
}

// Run tests
const tester = new FileUploadTester();
tester.runAllTests().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});





