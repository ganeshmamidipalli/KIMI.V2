#!/usr/bin/env node

/**
 * Test script for pgvector RAG system
 * This script will test the basic functionality of the local pgvector RAG system
 */

import { config } from 'dotenv';
import PgVectorRAGSystem from '../lib/pgvectorRAGSystem.js';

// Load environment variables
config({ path: './env.local' });

async function testPgVectorRAG() {
  console.log('🧪 Testing pgvector RAG System...');
  console.log('='.repeat(50));

  const ragSystem = new PgVectorRAGSystem();

  try {
    // Initialize the system
    console.log('1. Initializing RAG system...');
    const initialized = await ragSystem.initialize();
    
    if (!initialized) {
      throw new Error('Failed to initialize RAG system');
    }
    console.log('✅ RAG system initialized successfully');

    // Test system stats
    console.log('\n2. Getting system statistics...');
    const stats = await ragSystem.getSystemStats();
    console.log('System Stats:', JSON.stringify(stats, null, 2));

    // Test adding knowledge
    console.log('\n3. Testing knowledge addition...');
    const testContent = "This is a test document about procurement processes and vendor management.";
    const testMetadata = {
      document_type: 'test_document',
      file_name: 'test_procurement.txt',
      category: 'procurement'
    };
    
    const embeddingId = await ragSystem.addKnowledge(testContent, testMetadata);
    console.log(`✅ Added knowledge with embedding ID: ${embeddingId}`);

    // Test vector search
    console.log('\n4. Testing vector search...');
    const searchResults = await ragSystem.search('procurement processes', { k: 5 });
    console.log(`✅ Vector search returned ${searchResults.length} results`);
    
    if (searchResults.length > 0) {
      console.log('Sample result:', {
        content: searchResults[0].content.substring(0, 100) + '...',
        score: searchResults[0].score,
        type: searchResults[0].type
      });
    }

    // Test keyword search
    console.log('\n5. Testing keyword search...');
    const keywordResults = await ragSystem.keywordSearch('vendor management', 3);
    console.log(`✅ Keyword search returned ${keywordResults.length} results`);

    // Test hybrid search
    console.log('\n6. Testing hybrid search...');
    const hybridResults = await ragSystem.search('vendor procurement', { 
      searchType: 'hybrid',
      k: 5 
    });
    console.log(`✅ Hybrid search returned ${hybridResults.length} results`);

    // Test context retrieval
    console.log('\n7. Testing context retrieval...');
    const context = await ragSystem.getContext('How do I manage vendors?', { maxResults: 3 });
    console.log(`✅ Context retrieval returned ${context.length} results`);

    console.log('\n🎉 All tests passed successfully!');
    console.log('\n📋 Test Summary:');
    console.log(`   - System initialization: ✅`);
    console.log(`   - Knowledge addition: ✅`);
    console.log(`   - Vector search: ✅`);
    console.log(`   - Keyword search: ✅`);
    console.log(`   - Hybrid search: ✅`);
    console.log(`   - Context retrieval: ✅`);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error(error.stack);
  } finally {
    await ragSystem.close();
  }
}

// Run the test
testPgVectorRAG().catch(console.error);
