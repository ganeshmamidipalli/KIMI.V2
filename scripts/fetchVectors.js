#!/usr/bin/env node

/**
 * Script to fetch vectors from Pinecone using different approaches
 */

import { Pinecone } from '@pinecone-database/pinecone';
import { config } from 'dotenv';

// Load environment variables
config({ path: './env.local' });

async function fetchVectors() {
  console.log('🔍 Fetching vectors from Pinecone...');
  console.log('='.repeat(50));

  try {
    const pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });
    
    const index = pinecone.index(process.env.PINECONE_INDEX_NAME || 'kimibot');
    console.log('✅ Connected to Pinecone');

    // Get stats
    const stats = await index.describeIndexStats();
    console.log('Stats:', JSON.stringify(stats, null, 2));

    // Try different query approaches
    console.log('\n🔍 Testing different query approaches...');
    
    // Approach 1: Query with zero vector
    console.log('\n1. Query with zero vector:');
    try {
      const zeroVector = new Array(1536).fill(0);
      const response1 = await index.query({
        vector: zeroVector,
        topK: 10,
        includeMetadata: true,
        includeValues: false,
      });
      console.log(`   Results: ${response1.matches?.length || 0}`);
      if (response1.matches && response1.matches.length > 0) {
        console.log(`   Sample ID: ${response1.matches[0].id}`);
      }
    } catch (error) {
      console.log(`   Error: ${error.message}`);
    }

    // Approach 2: Query with random vector
    console.log('\n2. Query with random vector:');
    try {
      const randomVector = Array.from({ length: 1536 }, () => Math.random());
      const response2 = await index.query({
        vector: randomVector,
        topK: 10,
        includeMetadata: true,
        includeValues: false,
      });
      console.log(`   Results: ${response2.matches?.length || 0}`);
      if (response2.matches && response2.matches.length > 0) {
        console.log(`   Sample ID: ${response2.matches[0].id}`);
      }
    } catch (error) {
      console.log(`   Error: ${error.message}`);
    }

    // Approach 3: Try to fetch specific IDs (if we can guess them)
    console.log('\n3. Trying to fetch with common ID patterns:');
    const commonIds = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    
    try {
      const fetchResponse = await index.fetch(commonIds);
      const foundIds = Object.keys(fetchResponse.vectors || {});
      console.log(`   Found IDs: ${foundIds.length}`);
      if (foundIds.length > 0) {
        console.log(`   Sample IDs: ${foundIds.slice(0, 3).join(', ')}`);
      }
    } catch (error) {
      console.log(`   Error: ${error.message}`);
    }

    // Approach 4: Try with different namespaces
    console.log('\n4. Checking other namespaces:');
    if (stats.namespaces) {
      for (const [namespace, data] of Object.entries(stats.namespaces)) {
        console.log(`   Namespace '${namespace}': ${data.recordCount} vectors`);
      }
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Full error:', error);
  }
}

// Run the fetch test
fetchVectors().catch(console.error);
