#!/usr/bin/env node
// scripts/testChatbot.js - Test the chatbot API directly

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

class ChatbotTester {
  constructor() {
    this.baseUrl = 'http://localhost:3000';
    this.sessionId = 'test-session-' + Date.now();
  }

  async testQuestion(question, description) {
    console.log(`\n🤖 Testing: ${description}`);
    console.log(`❓ Question: "${question}"`);
    console.log('=' .repeat(60));

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: question,
          sessionId: this.sessionId
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      console.log(`✅ Response received`);
      console.log(`📊 Context used: ${data.context_used || 0} items`);
      console.log(`🎯 Intents detected: ${data.intents_detected?.join(', ') || 'none'}`);
      console.log(`💡 Suggestions: ${data.suggestions?.join(', ') || 'none'}`);
      console.log(`\n💬 Answer:`);
      console.log(data.reply);
      
      if (data.suggestions && data.suggestions.length > 0) {
        console.log(`\n🔗 Follow-up suggestions:`);
        data.suggestions.forEach((suggestion, index) => {
          console.log(`   ${index + 1}. ${suggestion}`);
        });
      }

      return data;
    } catch (error) {
      console.error(`❌ Error: ${error.message}`);
      return null;
    }
  }

  async runAllTests() {
    console.log('🚀 Starting Chatbot API Tests');
    console.log('=' .repeat(60));

    const testQuestions = [
      {
        question: "What companies do we have quotes from?",
        description: "General company overview"
      },
      {
        question: "Show me Microsoft quotes",
        description: "Company-specific search"
      },
      {
        question: "What security products are available?",
        description: "Product category search"
      },
      {
        question: "Compare Cisco and Palo Alto quotes",
        description: "Vendor comparison"
      },
      {
        question: "What's the pricing for AWS services?",
        description: "Pricing inquiry"
      },
      {
        question: "Find quotes for cloud infrastructure",
        description: "Technology category search"
      },
      {
        question: "What are the most expensive quotes?",
        description: "Price analysis"
      },
      {
        question: "Show me quotes from batch 1",
        description: "Batch-specific search"
      },
      {
        question: "What compliance requirements do we need?",
        description: "Compliance inquiry"
      },
      {
        question: "Help me create an RFQ for security software",
        description: "RFQ creation request"
      }
    ];

    const results = [];
    
    for (const test of testQuestions) {
      const result = await this.testQuestion(test.question, test.description);
      results.push({
        question: test.question,
        description: test.description,
        success: result !== null,
        contextUsed: result?.context_used || 0,
        intents: result?.intents_detected || []
      });
      
      // Wait a bit between requests to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(60));
    
    const successful = results.filter(r => r.success).length;
    const total = results.length;
    const avgContext = results.reduce((sum, r) => sum + r.contextUsed, 0) / total;
    
    console.log(`✅ Successful tests: ${successful}/${total} (${(successful/total*100).toFixed(1)}%)`);
    console.log(`📊 Average context used: ${avgContext.toFixed(1)} items`);
    
    console.log('\n📋 Detailed Results:');
    results.forEach((result, index) => {
      const status = result.success ? '✅' : '❌';
      console.log(`   ${index + 1}. ${status} ${result.description}`);
      console.log(`      Context: ${result.contextUsed} items, Intents: ${result.intents.join(', ') || 'none'}`);
    });

    return results;
  }
}

// Run tests
const tester = new ChatbotTester();
tester.runAllTests().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});

