#!/usr/bin/env node

/**
 * Script to check if there's any data in Pinecone that can be migrated
 */

import { Pinecone } from '@pinecone-database/pinecone';
import { config } from 'dotenv';

// Load environment variables
config({ path: './env.local' });

async function checkPineconeData() {
  console.log('🔍 Checking Pinecone data...');
  console.log('='.repeat(50));

  try {
    const pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });
    
    const indexName = process.env.PINECONE_INDEX_NAME || 'kimibot';
    const namespace = process.env.PINECONE_NAMESPACE || 'default';
    const index = pinecone.index(indexName);
    
    console.log(`📊 Checking index: ${indexName}`);
    console.log(`📊 Namespace: ${namespace}`);
    
    // Try to get stats with more detailed info
    const stats = await index.describeIndexStats();
    console.log('\n📈 Detailed Index Statistics:');
    console.log(JSON.stringify(stats, null, 2));
    
    // Try to query with a very permissive search
    console.log('\n🔍 Attempting to find any vectors...');
    const dummyVector = new Array(1536).fill(0.1);
    
    const queryResult = await index.query({
      vector: dummyVector,
      topK: 10,
      includeMetadata: true,
      includeValues: false,
    });
    
    console.log(`Query results: ${queryResult.matches?.length || 0} matches found`);
    
    if (queryResult.matches && queryResult.matches.length > 0) {
      console.log('\n📋 Sample matches:');
      queryResult.matches.slice(0, 3).forEach((match, index) => {
        console.log(`   ${index + 1}. ID: ${match.id}`);
        console.log(`      Score: ${match.score}`);
        console.log(`      Metadata keys: ${Object.keys(match.metadata || {}).join(', ')}`);
      });
    } else {
      console.log('\n⚠️  No vectors found in Pinecone index');
      console.log('This could mean:');
      console.log('   1. The index is empty');
      console.log('   2. The namespace is empty');
      console.log('   3. There might be an issue with the query');
    }
    
    // Try to fetch vectors directly (if the API supports it)
    console.log('\n🔍 Attempting direct vector fetch...');
    try {
      // This is a more direct approach to check if vectors exist
      const fetchResult = await index.fetch(['test-vector-id']);
      console.log('Fetch test result:', Object.keys(fetchResult.vectors || {}).length > 0 ? 'Vectors exist' : 'No vectors found');
    } catch (fetchError) {
      console.log('Direct fetch not available or failed:', fetchError.message);
    }
    
  } catch (error) {
    console.error('❌ Error checking Pinecone data:', error.message);
    console.error('Full error:', error);
  }
}

// Run the check
checkPineconeData().catch(console.error);
