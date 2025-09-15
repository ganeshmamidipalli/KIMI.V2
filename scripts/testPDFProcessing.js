#!/usr/bin/env node
// scripts/testPDFProcessing.js - Test PDF Processing and RAG System

import PDFProcessor from '../lib/pdfProcessor.js';
import EnhancedRAGSystem from '../lib/enhancedRAGSystem.js';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(process.cwd(), 'env.local') });

// Verify environment variables are loaded
if (!process.env.OPENAI_API_KEY || !process.env.PINECONE_API_KEY) {
  console.error('❌ Missing required environment variables');
  console.error('Please check your env.local file');
  process.exit(1);
}

class PDFProcessingTester {
  constructor() {
    this.processor = null;
    this.ragSystem = null;
  }

  async initialize() {
    this.processor = new PDFProcessor();
    this.ragSystem = new EnhancedRAGSystem();
  }

  // Test PDF text extraction
  async testPDFExtraction() {
    console.log('\n🧪 Testing PDF Text Extraction...');
    
    const testFiles = [
      'knowmadics_procurement_quotes/quote_1_MicrosoftGovernmentSolutions.pdf',
      'knowmadics_procurement_quotes_batch2/quote_batch2_1_SentinelOne.pdf'
    ];

    for (const filePath of testFiles) {
      const fullPath = path.join(process.cwd(), filePath);
      try {
        const fs = await import('fs');
        if (fs.existsSync(fullPath)) {
          console.log(`\n📄 Testing: ${filePath}`);
          
          const result = await this.processor.extractTextFromPDF(fullPath);
          if (result) {
            console.log(`   ✅ Text extracted: ${result.text.length} characters`);
            console.log(`   📊 Pages: ${result.pages}`);
            console.log(`   📝 Preview: ${result.text.substring(0, 200)}...`);
          } else {
            console.log(`   ❌ Failed to extract text`);
          }
        } else {
          console.log(`   ⚠️  File not found: ${filePath}`);
        }
      } catch (error) {
        console.log(`   ❌ Error: ${error.message}`);
      }
    }
  }

  // Test text chunking
  async testTextChunking() {
    console.log('\n🧪 Testing Text Chunking...');
    
    const sampleText = `
    This is a sample procurement document for testing purposes. It contains multiple sentences and paragraphs to test the chunking functionality.
    
    The document discusses various aspects of government procurement including compliance requirements, vendor selection criteria, and contract management processes.
    
    It also covers technical specifications, pricing models, and delivery schedules that are important for procurement professionals to understand.
    
    The final section includes terms and conditions, legal requirements, and contact information for the procurement team.
    `;

    const chunks = this.processor.chunkText(sampleText, {
      chunkSize: 200,
      chunkOverlap: 50,
      minChunkSize: 100
    });

    console.log(`   📊 Created ${chunks.length} chunks`);
    chunks.forEach((chunk, index) => {
      console.log(`   Chunk ${index + 1}: ${chunk.length} chars - "${chunk.substring(0, 50)}..."`);
    });
  }

  // Test metadata extraction
  async testMetadataExtraction() {
    console.log('\n🧪 Testing Metadata Extraction...');
    
    const testFilenames = [
      'quote_1_MicrosoftGovernmentSolutions.pdf',
      'quote_batch2_25_MicrosoftGovernmentSolutions.pdf',
      'quote_10_CrowdStrike.pdf',
      'quote_batch2_53_CrowdStrike.pdf'
    ];

    testFilenames.forEach(filename => {
      const metadata = this.processor.extractMetadataFromFilename(filename);
      console.log(`   📄 ${filename}:`);
      console.log(`      Batch: ${metadata.batch}`);
      console.log(`      Quote #: ${metadata.quoteNumber}`);
      console.log(`      Company: ${metadata.companyName}`);
    });
  }

  // Test RAG system initialization
  async testRAGSystem() {
    console.log('\n🧪 Testing RAG System Initialization...');
    
    try {
      const initialized = await this.ragSystem.initialize();
      if (initialized) {
        console.log('   ✅ RAG system initialized successfully');
        
        // Test basic search
        const results = await this.ragSystem.search("Microsoft", { k: 3 });
        console.log(`   🔍 Search test: Found ${results.length} results for "Microsoft"`);
        
        if (results.length > 0) {
          console.log('   📄 Sample result:');
          console.log(`      Content: ${results[0].content.substring(0, 100)}...`);
          console.log(`      Source: ${results[0].metadata.source}`);
          console.log(`      Type: ${results[0].metadata.type}`);
        }
      } else {
        console.log('   ❌ Failed to initialize RAG system');
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }
  }

  // Test PDF processing with dry run
  async testPDFProcessing() {
    console.log('\n🧪 Testing PDF Processing (Dry Run)...');
    
    try {
      const initialized = await this.processor.initialize();
      if (!initialized) {
        console.log('   ❌ Failed to initialize PDF processor');
        return;
      }

      // Test with a single file first
      const testFile = path.join(process.cwd(), 'knowmadics_procurement_quotes/quote_1_MicrosoftGovernmentSolutions.pdf');
      const fs = await import('fs');
      
      if (fs.existsSync(testFile)) {
        console.log('   📄 Processing single test file...');
        const result = await this.processor.processPDF(testFile);
        
        if (result.success) {
          console.log(`   ✅ Success: ${result.chunks} chunks created in ${result.processingTime}ms`);
          console.log(`   📊 Metadata: ${JSON.stringify(result.metadata, null, 2)}`);
        } else {
          console.log(`   ❌ Failed: ${result.error}`);
        }
      } else {
        console.log('   ⚠️  Test file not found');
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }
  }

  // Run all tests
  async runAllTests() {
    console.log('🚀 Starting PDF Processing Tests');
    console.log('=' .repeat(50));

    try {
      // Initialize systems
      await this.initialize();
      
      // Test basic functionality
      await this.testPDFExtraction();
      await this.testTextChunking();
      await this.testMetadataExtraction();
      
      // Test RAG system
      await this.testRAGSystem();
      
      // Test PDF processing
      await this.testPDFProcessing();
      
      console.log('\n🎉 All tests completed!');
      
    } catch (error) {
      console.error('\n❌ Test suite failed:', error.message);
      console.error(error.stack);
    }
  }
}

// Run tests
const tester = new PDFProcessingTester();
tester.runAllTests().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
