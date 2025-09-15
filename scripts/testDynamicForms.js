import fetch from 'node-fetch';

const API_BASE_URL = 'http://localhost:3001/api'; // Adjust if your Next.js app runs on a different port

const testUsers = [
  { email: 'john.doe@knowmadics.com', password: 'password123' },
  { email: 'jane.smith@knowmadics.com', password: 'password123' },
  { email: 'mike.johnson@knowmadics.com', password: 'password123' },
];

const procurementMessages = [
  "I need to buy laptops for my team",
  "Help me source software licenses",
  "I want to procure office furniture",
  "Can you help with vendor quotes?",
  "I need to create an RFQ for services"
];

let successfulTests = 0;
let failedTests = 0;

async function testLogin(email, password) {
  console.log(`\n🔐 Testing login for: ${email}`);
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();

    if (response.ok) {
      console.log('✅ Login successful!');
      console.log('User:', data.user);
      successfulTests++;
      return data.token;
    } else {
      console.log(`❌ Login failed: ${data.error}`);
      failedTests++;
      return null;
    }
  } catch (error) {
    console.error('❌ Login failed:', error.message);
    failedTests++;
    return null;
  }
}

async function testChat(token, message) {
  console.log(`\n💬 Testing chat with message: "${message}"`);
  try {
    const response = await fetch(`${API_BASE_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ message }),
    });
    const data = await response.json();

    if (response.ok) {
      console.log('✅ Chat successful!');
      console.log('Reply:', data.reply);
      if (data.suggestions) {
        console.log('Suggestions:', data.suggestions);
      }
      successfulTests++;
    } else {
      console.log(`❌ Chat failed: ${data.error}`);
      if (data.details) {
        console.log('Details:', data.details);
      }
      failedTests++;
    }
  } catch (error) {
    console.error('❌ Chat failed:', error.message);
    failedTests++;
  }
}

async function testFormValidation(threadId) {
  console.log(`\n📝 Testing form validation for thread: ${threadId}`);
  
  const testFormData = {
    need_summary: 'Need laptops for development team',
    category: 'hardware',
    quantity: '10',
    budget_total: '25000',
    pop_start: '2024-02-01',
    pop_end: '2024-02-28'
  };

  try {
    const response = await fetch(`${API_BASE_URL}/forms/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        threadId,
        step: 'need',
        data: testFormData
      }),
    });
    const data = await response.json();

    if (response.ok && data.ok) {
      console.log('✅ Form validation successful!');
      console.log('Next step:', data.nextStep);
      console.log('Can generate:', data.canGenerate);
      successfulTests++;
      return true;
    } else {
      console.log(`❌ Form validation failed: ${data.error || 'Unknown error'}`);
      failedTests++;
      return false;
    }
  } catch (error) {
    console.error('❌ Form validation failed:', error.message);
    failedTests++;
    return false;
  }
}

async function testEligibilityCheck(threadId) {
  console.log(`\n🔍 Testing eligibility check for thread: ${threadId}`);
  
  try {
    const response = await fetch(`${API_BASE_URL}/agreements/eligibility?threadId=${threadId}`);
    const data = await response.json();

    if (response.ok) {
      console.log('✅ Eligibility check successful!');
      console.log('Can generate:', data.canGenerate);
      console.log('Missing gates:', data.missing);
      successfulTests++;
      return data.canGenerate;
    } else {
      console.log(`❌ Eligibility check failed: ${data.error}`);
      failedTests++;
      return false;
    }
  } catch (error) {
    console.error('❌ Eligibility check failed:', error.message);
    failedTests++;
    return false;
  }
}

async function testDocumentGeneration(threadId) {
  console.log(`\n📄 Testing document generation for thread: ${threadId}`);
  
  const testPayload = {
    agreement_type: 'Contract',
    program: 'IT Infrastructure',
    projects: ['Laptop Refresh'],
    technical_poc: 'John Doe',
    estimated_cost: 25000,
    pop_start: '2024-02-01',
    pop_end: '2024-02-28',
    bidding_type: 'Competitive',
    vendors: [
      { name: 'Dell', poc: 'Jane Smith', email: 'jane@dell.com', price: 22000, lead_time: '2 weeks' },
      { name: 'HP', poc: 'Bob Johnson', email: 'bob@hp.com', price: 24000, lead_time: '3 weeks' },
      { name: 'Lenovo', poc: 'Alice Brown', email: 'alice@lenovo.com', price: 23000, lead_time: '2.5 weeks' }
    ],
    selection_rationale: 'Dell offers the best price-performance ratio and fastest delivery',
    approvals: { PMO: true, Finance: true, Contracts: false, EVP: false, President: false },
    attachments: []
  };

  try {
    const response = await fetch(`${API_BASE_URL}/agreements/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        threadId,
        payload: testPayload
      }),
    });
    const data = await response.json();

    if (response.ok) {
      console.log('✅ Document generation successful!');
      console.log('DOCX URL:', data.docxUrl);
      console.log('PDF URL:', data.pdfUrl);
      console.log('Checklist items:', data.checklist.length);
      successfulTests++;
      return true;
    } else {
      console.log(`❌ Document generation failed: ${data.error}`);
      if (data.details) {
        console.log('Details:', data.details);
      }
      failedTests++;
      return false;
    }
  } catch (error) {
    console.error('❌ Document generation failed:', error.message);
    failedTests++;
    return false;
  }
}

async function runTests() {
  console.log('🚀 Starting KIMI Dynamic Forms and Document Generation Tests\n');

  for (const user of testUsers) {
    const token = await testLogin(user.email, user.password);
    if (token) {
      // Test regular chat
      await testChat(token, "Hello KIMI, how are you?");
      
      // Test procurement intent detection
      await testChat(token, "I need to buy laptops for my team");
      
      // Test form validation
      const threadId = `test_thread_${Date.now()}`;
      const formValid = await testFormValidation(threadId);
      
      if (formValid) {
        // Test eligibility check
        await testEligibilityCheck(threadId);
        
        // Test document generation
        await testDocumentGeneration(threadId);
      }
    }
  }

  console.log('\n📊 Test Results:');
  console.log(`✅ Successful: ${successfulTests}`);
  console.log(`❌ Failed: ${failedTests}`);
  console.log(`📈 Success Rate: ${(successfulTests / (successfulTests + failedTests) * 100).toFixed(1)}%`);

  if (failedTests > 0) {
    console.log('\n⚠️  Some tests failed. Check the logs above for details.');
    process.exit(1);
  } else {
    console.log('\n🎉 All tests passed! KIMI dynamic forms and document generation are working correctly.');
    process.exit(0);
  }
}

runTests();
