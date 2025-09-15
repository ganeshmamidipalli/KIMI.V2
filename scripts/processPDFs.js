#!/usr/bin/env node
// scripts/processPDFs.js - Batch PDF Processing Script for KIMI Bot

import PDFProcessor from '../lib/pdfProcessor.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
dotenv.config({ path: path.join(process.cwd(), 'env.local') });

// Verify environment variables are loaded
if (!process.env.OPENAI_API_KEY || !process.env.PINECONE_API_KEY) {
  console.error('❌ Missing required environment variables');
  console.error('Please check your env.local file');
  process.exit(1);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class PDFBatchProcessor {
  constructor() {
    this.processor = new PDFProcessor();
    this.options = {
      batchSize: 3, // Process 3 PDFs at a time to avoid rate limits
      continueOnError: true,
      dryRun: false
    };
  }

  // Parse command line arguments
  parseArguments() {
    const args = process.argv.slice(2);
    
    for (let i = 0; i < args.length; i++) {
      switch (args[i]) {
        case '--dry-run':
          this.options.dryRun = true;
          break;
        case '--batch-size':
          this.options.batchSize = parseInt(args[i + 1]) || 3;
          i++;
          break;
        case '--clear-pinecone':
          this.options.clearPinecone = true;
          break;
        case '--batch1-only':
          this.options.batch1Only = true;
          break;
        case '--batch2-only':
          this.options.batch2Only = true;
          break;
        case '--help':
          this.showHelp();
          process.exit(0);
          break;
        default:
          break;
      }
    }
  }

  // Show help information
  showHelp() {
    console.log(`
📚 KIMI PDF Batch Processor

Usage: node scripts/processPDFs.js [options]

Options:
  --dry-run              Show what would be processed without actually processing
  --batch-size <number>  Number of PDFs to process simultaneously (default: 3)
  --clear-pinecone       Clear existing Pinecone data before processing
  --batch1-only          Process only batch 1 PDFs
  --batch2-only          Process only batch 2 PDFs
  --help                 Show this help message

Examples:
  node scripts/processPDFs.js
  node scripts/processPDFs.js --dry-run
  node scripts/processPDFs.js --batch-size 5 --clear-pinecone
  node scripts/processPDFs.js --batch1-only
    `);
  }

  // Validate environment
  validateEnvironment() {
    const required = [
      'OPENAI_API_KEY',
      'PINECONE_API_KEY',
      'PINECONE_INDEX_NAME'
    ];

    const missing = required.filter(key => !process.env[key]);
    
    if (missing.length > 0) {
      console.error('❌ Missing required environment variables:');
      missing.forEach(key => console.error(`   - ${key}`));
      console.error('\nPlease check your env.local file.');
      process.exit(1);
    }

    console.log('✅ Environment variables validated');
  }

  // Check if directories exist
  async checkDirectories() {
    const batch1Path = path.join(process.cwd(), 'knowmadics_procurement_quotes');
    const batch2Path = path.join(process.cwd(), 'knowmadics_procurement_quotes_batch2');
    
    const results = {
      batch1: { exists: false, path: batch1Path },
      batch2: { exists: false, path: batch2Path }
    };

    try {
      const fs = await import('fs');
      
      if (fs.existsSync(batch1Path)) {
        results.batch1.exists = true;
        const files = fs.readdirSync(batch1Path).filter(f => f.endsWith('.pdf'));
        results.batch1.fileCount = files.length;
        console.log(`✅ Batch 1 directory found: ${files.length} PDF files`);
      } else {
        console.log('⚠️  Batch 1 directory not found');
      }

      if (fs.existsSync(batch2Path)) {
        results.batch2.exists = true;
        const files = fs.readdirSync(batch2Path).filter(f => f.endsWith('.pdf'));
        results.batch2.fileCount = files.length;
        console.log(`✅ Batch 2 directory found: ${files.length} PDF files`);
      } else {
        console.log('⚠️  Batch 2 directory not found');
      }

      return results;
    } catch (error) {
      console.error('❌ Error checking directories:', error.message);
      process.exit(1);
    }
  }

  // Main processing function
  async run() {
    try {
      console.log('🚀 Starting KIMI PDF Batch Processor');
      console.log('=' .repeat(50));

      // Parse arguments
      this.parseArguments();

      // Validate environment
      this.validateEnvironment();

      // Check directories
      const dirs = await this.checkDirectories();

      // Initialize processor
      console.log('\n🔧 Initializing PDF processor...');
      const initialized = await this.processor.initialize();
      if (!initialized) {
        console.error('❌ Failed to initialize PDF processor');
        process.exit(1);
      }

      // Clear Pinecone if requested
      if (this.options.clearPinecone) {
        console.log('\n🗑️  Clearing existing Pinecone data...');
        const cleared = await this.processor.clearPineconeData();
        if (!cleared) {
          console.error('❌ Failed to clear Pinecone data');
          process.exit(1);
        }
      }

      // Process based on options
      let results = null;

      if (this.options.batch1Only && dirs.batch1.exists) {
        console.log('\n📁 Processing Batch 1 only...');
        results = await this.processor.processDirectory(dirs.batch1.path, this.options);
      } else if (this.options.batch2Only && dirs.batch2.exists) {
        console.log('\n📁 Processing Batch 2 only...');
        results = await this.processor.processDirectory(dirs.batch2.path, this.options);
      } else {
        console.log('\n📁 Processing all directories...');
        results = await this.processor.processAllDirectories(this.options);
      }

      // Show final results
      this.showFinalResults(results);

      // Show statistics
      const stats = this.processor.getStats();
      console.log('\n📊 Processing Statistics:');
      console.log(`   Total files processed: ${stats.totalProcessed}`);
      console.log(`   Total chunks created: ${stats.totalChunks}`);
      console.log(`   Total errors: ${stats.totalErrors}`);
      console.log(`   Average time per file: ${(stats.averageTimePerFile / 1000).toFixed(2)}s`);
      console.log(`   Average chunks per file: ${stats.averageChunksPerFile.toFixed(1)}`);

      console.log('\n🎉 PDF processing completed successfully!');

    } catch (error) {
      console.error('\n❌ Fatal error during processing:', error.message);
      console.error(error.stack);
      process.exit(1);
    }
  }

  // Show final results
  showFinalResults(results) {
    console.log('\n' + '='.repeat(60));
    console.log('📊 FINAL RESULTS');
    console.log('='.repeat(60));

    if (results.combined) {
      // Combined results
      console.log(`✅ Total successful: ${results.combined.successful}`);
      console.log(`❌ Total failed: ${results.combined.failed}`);
      console.log(`📄 Total chunks: ${results.combined.totalChunks}`);
      console.log(`⏱️  Total time: ${(results.combined.totalTime / 1000).toFixed(2)}s`);
      
      if (results.batch1) {
        console.log(`\n📁 Batch 1: ${results.batch1.successful.length} successful, ${results.batch1.failed.length} failed`);
      }
      if (results.batch2) {
        console.log(`📁 Batch 2: ${results.batch2.successful.length} successful, ${results.batch2.failed.length} failed`);
      }
    } else {
      // Single batch results
      console.log(`✅ Successful: ${results.successful.length}`);
      console.log(`❌ Failed: ${results.failed.length}`);
      console.log(`📄 Total chunks: ${results.totalChunks}`);
      console.log(`⏱️  Total time: ${(results.totalTime / 1000).toFixed(2)}s`);
    }

    // Show failed files if any
    const failedFiles = results.failed || (results.combined ? 
      [...(results.batch1?.failed || []), ...(results.batch2?.failed || [])] : []);
    
    if (failedFiles.length > 0) {
      console.log('\n❌ Failed files:');
      failedFiles.forEach(failure => {
        console.log(`   - ${failure.filename}: ${failure.error}`);
      });
    }
  }
}

// Run the processor
const processor = new PDFBatchProcessor();
processor.run().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
