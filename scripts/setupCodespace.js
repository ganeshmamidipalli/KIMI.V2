#!/usr/bin/env node

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

console.log('🚀 Setting up KIMI in GitHub Codespaces...\n');

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function runCommand(command, description) {
  try {
    log(`📦 ${description}...`, 'blue');
    execSync(command, { stdio: 'inherit' });
    log(`✅ ${description} completed`, 'green');
  } catch (error) {
    log(`❌ ${description} failed: ${error.message}`, 'red');
    throw error;
  }
}

function checkFileExists(filePath) {
  return fs.existsSync(filePath);
}

function createEnvFile() {
  const envPath = '.env.local';
  if (!checkFileExists(envPath)) {
    log('📝 Creating .env.local file...', 'yellow');
    const envContent = `# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=kimidb
DB_USER=kimi
DB_PASSWORD=kimi_password

# JWT Configuration
JWT_SECRET=kimi-super-secret-jwt-key-2024-codespace-ready

# Application Configuration
NODE_ENV=development

# Vector Database (using local pgvector)
VECTOR_DB_HOST=localhost
VECTOR_DB_PORT=5432
VECTOR_DB_NAME=kimidb
VECTOR_DB_USER=kimi
VECTOR_DB_PASSWORD=kimi_password
`;
    fs.writeFileSync(envPath, envContent);
    log('✅ .env.local file created', 'green');
    log('⚠️  Please update OPENAI_API_KEY in .env.local', 'yellow');
  } else {
    log('✅ .env.local file already exists', 'green');
  }
}

function createDocumentsDirectory() {
  const docsDir = path.join(process.cwd(), 'public', 'documents');
  if (!fs.existsSync(docsDir)) {
    log('📁 Creating documents directory...', 'yellow');
    fs.mkdirSync(docsDir, { recursive: true });
    log('✅ Documents directory created', 'green');
  } else {
    log('✅ Documents directory already exists', 'green');
  }
}

async function setupDatabase() {
  try {
    log('🗄️  Setting up database...', 'blue');
    
    // Wait for database to be ready
    log('⏳ Waiting for database to be ready...', 'yellow');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Test database connection
    runCommand('docker exec kimidb-postgres psql -U kimi -d kimidb -c "SELECT version();"', 'Testing database connection');
    
    // Initialize schema if needed
    runCommand('docker exec -i kimidb-postgres psql -U kimi -d kimidb < database/schema.sql', 'Initializing database schema');
    
    log('✅ Database setup completed', 'green');
  } catch (error) {
    log('⚠️  Database setup failed - this is normal if PostgreSQL is not running yet', 'yellow');
    log('   The database will be set up when Docker starts', 'yellow');
  }
}

async function main() {
  try {
    log('🔍 Checking Codespaces environment...', 'blue');
    
    // Check if we're in Codespaces
    const isCodespace = process.env.CODESPACES === 'true';
    if (isCodespace) {
      log('✅ Running in GitHub Codespaces', 'green');
    } else {
      log('⚠️  Not running in Codespaces - some features may not work', 'yellow');
    }
    
    // Create necessary files and directories
    createEnvFile();
    createDocumentsDirectory();
    
    // Setup database (if possible)
    await setupDatabase();
    
    log('\n🎉 KIMI setup completed successfully!', 'green');
    log('\n📋 Next steps:', 'bold');
    log('   1. Update OPENAI_API_KEY in .env.local', 'blue');
    log('   2. Run: npm run dev', 'blue');
    log('   3. Open: http://localhost:3000', 'blue');
    log('\n🛠️  Available commands:', 'bold');
    log('   - npm run dev        : Start development server', 'blue');
    log('   - npm run build      : Build for production', 'blue');
    log('   - npm run start      : Start production server', 'blue');
    log('   - npm run test       : Run tests', 'blue');
    log('\n🔗 Ports:', 'bold');
    log('   - 3000: KIMI Application', 'blue');
    log('   - 5432: PostgreSQL Database', 'blue');
    log('   - 5050: pgAdmin (if enabled)', 'blue');
    
  } catch (error) {
    log(`\n❌ Setup failed: ${error.message}`, 'red');
    process.exit(1);
  }
}

main();
