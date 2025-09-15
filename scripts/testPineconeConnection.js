#!/usr/bin/env node

/**
 * Test script to verify Pinecone connection and get basic stats
 */

import { Pinecone } from '@pinecone-database/pinecone';
import { config } from 'dotenv';

// Load environment variables
config({ path: './env.local' });

async function testPineconeConnection() {
  console.log('🔍 Testing Pinecone connection...');
  console.log('='.repeat(50));

  try {
    // Initialize Pinecone
    const pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });
    
    console.log('✅ Pinecone client initialized');
    
    const indexName = process.env.PINECONE_INDEX_NAME || 'kimibot';
    const namespace = process.env.PINECONE_NAMESPACE || 'default';
    
    console.log(`📊 Index: ${indexName}`);
    console.log(`📊 Namespace: ${namespace}`);
    
    // Get the index
    const index = pinecone.index(indexName);
    console.log('✅ Index connection established');
    
    // Get index stats
    console.log('\n📈 Getting index statistics...');
    const stats = await index.describeIndexStats();
    
    console.log('Index Statistics:');
    console.log(`   Total vectors: ${stats.totalVectorCount}`);
    console.log(`   Dimension: ${stats.dimension}`);
    console.log(`   Namespaces: ${Object.keys(stats.namespaces || {}).length}`);
    
    if (stats.namespaces && stats.namespaces[namespace]) {
      const namespaceStats = stats.namespaces[namespace];
      console.log(`\nNamespace '${namespace}' Statistics:`);
      console.log(`   Vector count: ${namespaceStats.vectorCount}`);
    } else {
      console.log(`\n⚠️  No data found in namespace '${namespace}'`);
    }
    
    // Test a simple query
    console.log('\n🔍 Testing vector query...');
    const dummyVector = new Array(1536).fill(0.1);
    
    try {
      const queryResult = await index.query({
        vector: dummyVector,
        topK: 1,
        includeMetadata: true,
        includeValues: false,
      });
      
      if (queryResult.matches && queryResult.matches.length > 0) {
        console.log(`✅ Query successful - found ${queryResult.matches.length} matches`);
        console.log(`   Sample match ID: ${queryResult.matches[0].id}`);
      } else {
        console.log('ℹ️  Query successful but no matches found');
      }
    } catch (queryError) {
      console.log(`⚠️  Query test failed: ${queryError.message}`);
    }
    
    console.log('\n✅ Pinecone connection test completed successfully!');
    
  } catch (error) {
    console.error('❌ Pinecone connection test failed:', error.message);
    console.error('Error details:', error);
  }
}

// Run the test
testPineconeConnection().catch(console.error);
