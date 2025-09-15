#!/usr/bin/env node

import { execSync, spawn } from 'child_process';
import fs from 'fs';

console.log('🚀 Starting KIMI Bot - Full Stack Application\n');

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

function checkDockerRunning() {
  try {
    execSync('docker ps', { stdio: 'pipe' });
    return true;
  } catch (error) {
    return false;
  }
}

function waitForDatabase(maxAttempts = 30) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const checkDb = () => {
      attempts++;
      try {
        execSync('docker exec kimi-postgres pg_isready -U kimi', { stdio: 'pipe' });
        log('✅ Database is ready!', 'green');
        resolve();
      } catch (error) {
        if (attempts >= maxAttempts) {
          reject(new Error('Database failed to start within timeout'));
          return;
        }
        log(`⏳ Waiting for database... (${attempts}/${maxAttempts})`, 'yellow');
        setTimeout(checkDb, 2000);
      }
    };
    checkDb();
  });
}

async function startDatabase() {
  log('🐳 Starting PostgreSQL database...', 'blue');
  
  try {
    // Start database
    execSync('docker-compose up -d', { stdio: 'inherit' });
    
    // Wait for database to be ready
    await waitForDatabase();
    
    // Setup database tables and users
    log('📊 Setting up database tables...', 'blue');
    execSync('node scripts/createFormTables.js', { stdio: 'inherit' });
    
    log('👥 Creating test users...', 'blue');
    execSync('node scripts/createTestUsers.js', { stdio: 'inherit' });
    
    log('✅ Database setup completed!', 'green');
  } catch (error) {
    log(`❌ Database setup failed: ${error.message}`, 'red');
    throw error;
  }
}

function startApplication() {
  log('⚛️  Starting Next.js application...', 'blue');
  
  const app = spawn('npm', ['run', 'dev'], {
    stdio: 'inherit',
    shell: true
  });
  
  app.on('error', (error) => {
    log(`❌ Application failed to start: ${error.message}`, 'red');
  });
  
  app.on('close', (code) => {
    if (code !== 0) {
      log(`❌ Application exited with code ${code}`, 'red');
    }
  });
  
  return app;
}

function setupGracefulShutdown(app) {
  const shutdown = () => {
    log('\n🛑 Shutting down KIMI Bot...', 'yellow');
    
    // Kill the application
    if (app && !app.killed) {
      app.kill('SIGTERM');
    }
    
    // Stop database
    try {
      execSync('docker-compose down', { stdio: 'pipe' });
      log('✅ Database stopped', 'green');
    } catch (error) {
      log('⚠️  Error stopping database', 'yellow');
    }
    
    log('👋 Goodbye!', 'green');
    process.exit(0);
  };
  
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

async function main() {
  try {
    // Check if Docker is running
    if (!checkDockerRunning()) {
      log('❌ Docker is not running. Please start Docker Desktop first.', 'red');
      process.exit(1);
    }
    
    // Start database
    await startDatabase();
    
    // Start application
    const app = startApplication();
    
    // Setup graceful shutdown
    setupGracefulShutdown(app);
    
    // Show success message
    setTimeout(() => {
      log('\n🎉 KIMI Bot is now running!', 'green');
      log('\n📋 Access URLs:', 'bold');
      log('   🌐 Application: http://localhost:3000', 'blue');
      log('   🗄️  Database: localhost:5432', 'blue');
      log('\n👤 Test Credentials:', 'bold');
      log('   📧 john.doe@knowmadics.com / password123', 'blue');
      log('   📧 jane.smith@knowmadics.com / password123', 'blue');
      log('   📧 mike.johnson@knowmadics.com / password123', 'blue');
      log('\n💡 Try saying: "I need to buy laptops for my team"', 'yellow');
      log('\n🛑 Press Ctrl+C to stop the application', 'yellow');
    }, 3000);
    
  } catch (error) {
    log(`\n❌ Failed to start KIMI Bot: ${error.message}`, 'red');
    process.exit(1);
  }
}

main();
