#!/usr/bin/env node

/**
 * Script to list vectors from Pinecone using LangChain
 */

import { Pinecone } from '@pinecone-database/pinecone';
import { PineconeStore } from '@langchain/pinecone';
import { OpenAIEmbeddings } from '@langchain/openai';
import { config } from 'dotenv';

// Load environment variables
config({ path: './env.local' });

async function listPineconeVectors() {
  console.log('🔍 Listing vectors from Pinecone using LangChain...');
  console.log('='.repeat(60));

  try {
    // Initialize Pinecone
    const pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });
    
    const index = pinecone.index(process.env.PINECONE_INDEX_NAME || 'kimibot');
    console.log('✅ Connected to Pinecone');

    // Initialize embeddings
    const embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: "text-embedding-ada-002",
    });

    // Initialize vector store
    const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
      pineconeIndex: index,
      namespace: process.env.PINECONE_NAMESPACE || "default",
    });
    console.log('✅ Vector store initialized');

    // Get stats
    const stats = await index.describeIndexStats();
    console.log('\n📊 Index Statistics:');
    console.log(`   Total vectors: ${stats.totalRecordCount}`);
    console.log(`   Dimension: ${stats.dimension}`);
    
    if (stats.namespaces && stats.namespaces.default) {
      console.log(`   Vectors in default namespace: ${stats.namespaces.default.recordCount}`);
    }

    // Try to search for any content
    console.log('\n🔍 Testing search functionality...');
    
    const testQueries = [
      "procurement",
      "vendor",
      "sourcing",
      "contract",
      "quote"
    ];

    for (const query of testQueries) {
      try {
        console.log(`\n   Searching for: "${query}"`);
        const results = await vectorStore.similaritySearch(query, 3);
        console.log(`   Found ${results.length} results`);
        
        if (results.length > 0) {
          console.log(`   Sample result:`);
          console.log(`     Content: ${results[0].pageContent.substring(0, 100)}...`);
          console.log(`     Metadata: ${JSON.stringify(results[0].metadata, null, 2)}`);
          break; // If we found results, we can stop
        }
      } catch (searchError) {
        console.log(`   Search failed: ${searchError.message}`);
      }
    }

    // Try to get some vectors using a very generic search
    console.log('\n🔍 Trying generic search...');
    try {
      const genericResults = await vectorStore.similaritySearch("the", 10);
      console.log(`   Generic search found ${genericResults.length} results`);
      
      if (genericResults.length > 0) {
        console.log('\n📋 Sample vectors found:');
        genericResults.slice(0, 3).forEach((result, index) => {
          console.log(`   ${index + 1}. Content: ${result.pageContent.substring(0, 80)}...`);
          console.log(`      Metadata keys: ${Object.keys(result.metadata || {}).join(', ')}`);
        });
      }
    } catch (genericError) {
      console.log(`   Generic search failed: ${genericError.message}`);
    }

    console.log('\n✅ Vector listing completed');

  } catch (error) {
    console.error('❌ Error listing vectors:', error.message);
    console.error('Full error:', error);
  }
}

// Run the listing
listPineconeVectors().catch(console.error);
