# KIMI - Knowmadics Sourcing Intelligence

KIMI is an AI-powered procurement and sourcing assistant that guides users through a comprehensive 5-step procurement workflow, from initial needs discovery to final document generation.

## 🚀 Features

- **Intelligent Intent Detection**: Automatically detects procurement-related messages
- **5-Step Procurement Workflow**: Structured process from discovery to delivery tracking
- **RAG-Powered Responses**: Enhanced with Retrieval-Augmented Generation using pgvector
- **Dynamic Form System**: Step-based forms with validation and auto-advancement
- **Document Generation**: Automated New Supplier Agreement creation
- **Policy Compliance**: Built-in policy checking and approver routing
- **File Upload Support**: Drag-and-drop file handling for quotes and SOW documents

## 🏗️ Architecture

- **Frontend**: Next.js 15.5.3 with React 18
- **Backend**: Node.js with Express-style API routes
- **Database**: PostgreSQL with pgvector extension
- **AI**: OpenAI GPT-4o with LangChain
- **Vector Search**: pgvector for semantic search
- **Authentication**: JWT with bcryptjs

## 📋 Prerequisites

- Node.js 18+ 
- Docker and Docker Compose
- OpenAI API Key
- PostgreSQL (via Docker)

## 🚀 Quick Start

### Option 1: GitHub Codespaces (Recommended)

1. **Open in Codespaces**: Click the "Code" button and select "Codespaces"
2. **Wait for setup**: Codespaces will automatically install dependencies
3. **Set environment variables**: Copy `.env.example` to `.env.local` and add your API keys
4. **Start the application**: Run the setup commands below

### Option 2: Local Development

1. **Clone the repository**:
   ```bash
   git clone https://github.com/work-with-ganesh/KIMI.V1.git
   cd KIMI.V1
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your API keys
   ```

4. **Start the database**:
   ```bash
   docker-compose up -d
   ```

5. **Initialize the database**:
   ```bash
   docker exec -i kimidb-postgres psql -U kimi -d kimidb < database/schema.sql
   ```

6. **Start the application**:
   ```bash
   npm run dev
   ```

## 🔧 Environment Variables

Create a `.env.local` file with the following variables:

```env
# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=kimidb
DB_USER=kimi
DB_PASSWORD=kimi_password

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Application Configuration
NODE_ENV=development
```

## 📊 Database Schema

The application uses PostgreSQL with the following key tables:

- `users` - User management
- `chat_sessions` - Chat session tracking
- `chat_messages` - Message history
- `procurement_projects` - Project management
- `vendors` - Vendor database
- `quotes` - Quote management
- `rfqs` - Request for Quote tracking
- `approvals` - Approval workflow
- `documents` - Document storage
- `document_embeddings` - Vector embeddings for RAG

## 🔄 Procurement Workflow

1. **Define Need** - Requirements, category, budget, timeline
2. **Source Options** - Vendor identification (minimum 3 vendors)
3. **Price & Quotes** - RFQ creation and quote collection
4. **Evaluate & Recommend** - Vendor comparison and selection
5. **Approvals & Handoff** - Approval workflow and document generation

## 🛠️ Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run setup` - Complete project setup
- `npm run start:full` - Start with database
- `npm run start:db` - Start database only
- `npm run stop` - Stop database

## 🧪 Testing

Test individual components:

```bash
# Test RAG system
node scripts/testPgVectorRAG.js

# Test dynamic forms
node scripts/testDynamicForms.js

# Test PDF processing
node scripts/testPDFProcessing.js
```

## 📁 Project Structure

```
KIMI.V1/
├── components/          # React components
├── pages/              # Next.js pages and API routes
├── lib/                # Core libraries (RAG, auth, etc.)
├── styles/             # CSS modules
├── scripts/            # Utility scripts
├── database/           # Database schema and migrations
├── data/               # Knowledge base and sample data
├── public/             # Static assets
└── docker-compose.yml  # Database configuration
```

## 🔐 Security

- JWT-based authentication
- Input validation and sanitization
- SQL injection prevention
- CORS configuration
- Environment variable protection

## 🚀 Deployment

### GitHub Codespaces

The project is optimized for GitHub Codespaces with:

- Automatic dependency installation
- Pre-configured development environment
- Database setup via Docker
- Port forwarding for web access

### Production Deployment

For production deployment:

1. Set up a PostgreSQL database with pgvector
2. Configure environment variables
3. Build the application: `npm run build`
4. Start the production server: `npm run start`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is proprietary software owned by Knowmadics.

## 🆘 Support

For technical support or questions, please contact the development team or create an issue in the repository.

## 🔄 Updates

- **v1.0.0** - Initial release with 5-step procurement workflow
- **v1.1.0** - Added RAG system with pgvector
- **v1.2.0** - Enhanced UI and mobile responsiveness