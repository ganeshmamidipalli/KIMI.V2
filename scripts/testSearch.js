#!/usr/bin/env node
// scripts/testSearch.js - Test the enhanced RAG system with PDF data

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

class SearchTester {
  constructor() {
    this.ragSystem = null;
  }

  async initialize() {
    this.ragSystem = new EnhancedRAGSystem();
    await this.ragSystem.initialize();
  }

  async testSearch(query, options = {}) {
    console.log(`\n🔍 Testing search: "${query}"`);
    console.log('=' .repeat(50));
    
    const results = await this.ragSystem.search(query, options);
    
    console.log(`📊 Found ${results.length} results`);
    
    results.forEach((result, index) => {
      console.log(`\n📄 Result ${index + 1}:`);
      console.log(`   Source: ${result.metadata.source}`);
      console.log(`   Type: ${result.metadata.type}`);
      console.log(`   Company: ${result.metadata.companyName || 'N/A'}`);
      console.log(`   Batch: ${result.metadata.batch || 'N/A'}`);
      console.log(`   Quote #: ${result.metadata.quoteNumber || 'N/A'}`);
      console.log(`   Content: ${result.content.substring(0, 200)}...`);
    });
    
    return results;
  }

  async testCompanySearch(companyName) {
    console.log(`\n🏢 Testing company search: "${companyName}"`);
    console.log('=' .repeat(50));
    
    const results = await this.ragSystem.searchProcurementQuotes(companyName, {
      k: 5,
      companyFilter: companyName
    });
    
    console.log(`📊 Found ${results.length} quotes for ${companyName}`);
    
    results.forEach((result, index) => {
      console.log(`\n📄 Quote ${index + 1}:`);
      console.log(`   Batch: ${result.metadata.batch}`);
      console.log(`   Quote #: ${result.metadata.quoteNumber}`);
      console.log(`   Content: ${result.content.substring(0, 150)}...`);
    });
    
    return results;
  }

  async testBatchSearch(batch) {
    console.log(`\n📦 Testing batch search: "${batch}"`);
    console.log('=' .repeat(50));
    
    const results = await this.ragSystem.searchProcurementQuotes("", {
      k: 10,
      batchFilter: batch
    });
    
    const companies = [...new Set(results.map(r => r.metadata.companyName))];
    
    console.log(`📊 Found ${results.length} quotes in ${batch}`);
    console.log(`🏢 Companies: ${companies.join(', ')}`);
    
    return results;
  }

  async runAllTests() {
    console.log('🚀 Starting Search Tests');
    console.log('=' .repeat(50));

    try {
      await this.initialize();
      
      // Test general searches
      await this.testSearch("Microsoft", { k: 3 });
      await this.testSearch("Cisco", { k: 3 });
      await this.testSearch("security", { k: 3 });
      
      // Test company-specific searches
      await this.testCompanySearch("MicrosoftGovernmentSolutions");
      await this.testCompanySearch("CiscoSystems");
      
      // Test batch searches
      await this.testBatchSearch("batch1");
      await this.testBatchSearch("batch2");
      
      // Test mixed searches
      await this.testSearch("Microsoft security", { k: 5 });
      await this.testSearch("AWS cloud", { k: 5 });
      
      console.log('\n🎉 All search tests completed!');
      
    } catch (error) {
      console.error('\n❌ Search tests failed:', error.message);
      console.error(error.stack);
    }
  }
}

// Run tests
const tester = new SearchTester();
tester.runAllTests().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});

