#!/usr/bin/env node

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

console.log('🚀 Setting up KIMI Bot Project...\n');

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
    const envContent = `# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=kimidb
DB_USER=kimi
DB_PASSWORD=kimi_password

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Next.js Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-nextauth-secret-key

# Application Configuration
NODE_ENV=development
`;
    fs.writeFileSync(envPath, envContent);
    log('✅ .env.local file created', 'green');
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
    
    // Create form tables
    runCommand('node scripts/createFormTables.js', 'Creating form tables');
    
    // Create test users
    runCommand('node scripts/createTestUsers.js', 'Creating test users');
    
    log('✅ Database setup completed', 'green');
  } catch (error) {
    log('⚠️  Database setup failed - this is normal if PostgreSQL is not running yet', 'yellow');
    log('   The database will be set up when Docker starts', 'yellow');
  }
}

function checkDocker() {
  try {
    execSync('docker --version', { stdio: 'pipe' });
    execSync('docker-compose --version', { stdio: 'pipe' });
    return true;
  } catch (error) {
    return false;
  }
}

function checkNodeVersion() {
  try {
    const version = execSync('node --version', { encoding: 'utf8' }).trim();
    const majorVersion = parseInt(version.slice(1).split('.')[0]);
    if (majorVersion < 18) {
      log('❌ Node.js version 18 or higher is required', 'red');
      log(`   Current version: ${version}`, 'red');
      return false;
    }
    log(`✅ Node.js version: ${version}`, 'green');
    return true;
  } catch (error) {
    log('❌ Node.js is not installed', 'red');
    return false;
  }
}

async function main() {
  try {
    log('🔍 Checking system requirements...', 'blue');
    
    // Check Node.js version
    if (!checkNodeVersion()) {
      process.exit(1);
    }
    
    // Check Docker
    if (!checkDocker()) {
      log('❌ Docker and Docker Compose are required but not installed', 'red');
      log('   Please install Docker Desktop from https://www.docker.com/products/docker-desktop', 'red');
      process.exit(1);
    }
    log('✅ Docker and Docker Compose are available', 'green');
    
    // Install dependencies
    runCommand('npm install', 'Installing dependencies');
    
    // Create necessary files and directories
    createEnvFile();
    createDocumentsDirectory();
    
    // Setup database (if possible)
    await setupDatabase();
    
    log('\n🎉 Project setup completed successfully!', 'green');
    log('\n📋 Next steps:', 'bold');
    log('   1. Run: npm run start:all', 'blue');
    log('   2. Open: http://localhost:3000', 'blue');
    log('   3. Login with test credentials:', 'blue');
    log('      - john.doe@knowmadics.com / password123', 'blue');
    log('      - jane.smith@knowmadics.com / password123', 'blue');
    log('      - mike.johnson@knowmadics.com / password123', 'blue');
    log('\n🛠️  Available commands:', 'bold');
    log('   - npm run start:all    : Start everything (database + app)', 'blue');
    log('   - npm run start:full   : Start app with database', 'blue');
    log('   - npm run start:db     : Start database only', 'blue');
    log('   - npm run start:app    : Start app only', 'blue');
    log('   - npm run stop         : Stop database', 'blue');
    log('   - npm run reset        : Reset and restart everything', 'blue');
    log('   - npm run test         : Run tests', 'blue');
    
  } catch (error) {
    log(`\n❌ Setup failed: ${error.message}`, 'red');
    process.exit(1);
  }
}

main();
