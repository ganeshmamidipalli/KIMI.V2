// lib/pgvectorRAGSystem.js - RAG System using local PostgreSQL with pgvector
import { OpenAIEmbeddings } from "@langchain/openai";
import { Pool } from 'pg';
import { Document } from "langchain/document";
import fs from "fs";
import path from "path";

class PgVectorRAGSystem {
  constructor() {
    this.embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: "text-embedding-3-small", // Updated to use the newer model
    });

    // Database configuration
    this.dbConfig = {
      user: process.env.DB_USER || 'kimi',
      host: process.env.DB_HOST || 'localhost',
      database: process.env.DB_NAME || 'kimidb',
      password: process.env.DB_PASSWORD || 'kimi_password',
      port: process.env.DB_PORT || 5432,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    };

    this.dbPool = new Pool(this.dbConfig);
    this.knowledgeBase = null;
  }

  // Initialize the RAG system
  async initialize() {
    try {
      console.log("Initializing pgvector RAG System...");
      
      // Test database connection
      await this.testConnection();
      
      // Load knowledge base
      await this.loadKnowledgeBase();
      
      console.log("pgvector RAG System initialized successfully");
      return true;
    } catch (error) {
      console.error("Failed to initialize pgvector RAG system:", error);
      return false;
    }
  }

  // Test database connection
  async testConnection() {
    try {
      const client = await this.dbPool.connect();
      await client.query('SELECT NOW()');
      client.release();
      console.log("✅ Connected to PostgreSQL database with pgvector");
    } catch (error) {
      console.error("❌ Database connection failed:", error.message);
      throw error;
    }
  }

  // Load knowledge base from JSON file
  async loadKnowledgeBase() {
    try {
      const filePath = path.join(process.cwd(), "data", "sourcing-knowledge.json");
      const data = fs.readFileSync(filePath, "utf8");
      this.knowledgeBase = JSON.parse(data);
      console.log("Knowledge base loaded successfully");
    } catch (error) {
      console.error("Failed to load knowledge base:", error);
      this.knowledgeBase = { 
        sourcing_workflows: [], 
        vendor_categories: [], 
        procurement_templates: [], 
        compliance_requirements: [], 
        best_practices: [] 
      };
    }
  }

  // Generate embedding for text
  async generateEmbedding(text) {
    try {
      const embedding = await this.embeddings.embedQuery(text);
      return embedding;
    } catch (error) {
      console.error("Failed to generate embedding:", error);
      throw error;
    }
  }

  // Enhanced search with pgvector integration
  async search(query, options = {}) {
    const {
      k = 8,
      filters = {},
      searchType = "hybrid",
      includePDFs = true,
      includeKnowledgeBase = true,
      threshold = 0.01
    } = options;

    try {
      let results = [];
      console.log(`Starting pgvector RAG search for: "${query}"`);

      // Vector search in pgvector (includes PDFs and knowledge base)
      if (searchType === "hybrid" || searchType === "vector") {
        console.log("Performing vector similarity search...");
        try {
          const vectorResults = await this.vectorSimilaritySearch(query, k, threshold);
          console.log(`Vector search returned ${vectorResults.length} results`);
          
          results = results.concat(vectorResults);
        } catch (vectorError) {
          console.error("Vector search failed:", vectorError.message);
        }
      }

      // Keyword search in knowledge base (if enabled)
      if ((searchType === "hybrid" || searchType === "keyword") && includeKnowledgeBase) {
        console.log("Performing keyword search in knowledge base...");
        const keywordResults = this.keywordSearch(query, k);
        console.log(`Keyword search returned ${keywordResults.length} results`);
        results = results.concat(keywordResults);
      }

      // Remove duplicates and rank results
      const uniqueResults = this.deduplicateAndRank(results);
      
      // Filter by source if specified
      let filteredResults = uniqueResults;
      if (!includePDFs) {
        filteredResults = uniqueResults.filter(r => r.metadata.source !== 'procurement_quotes');
      }
      if (!includeKnowledgeBase) {
        filteredResults = filteredResults.filter(r => r.metadata.source === 'procurement_quotes');
      }
      
      console.log(`pgvector RAG search completed: ${filteredResults.length} results for "${query}"`);
      return filteredResults.slice(0, k);
    } catch (error) {
      console.error("pgvector RAG search failed:", error);
      return [];
    }
  }

  // Vector similarity search using pgvector
  async vectorSimilaritySearch(query, k = 8, threshold = 0.7) {
    try {
      // Generate embedding for the query
      const queryEmbedding = await this.generateEmbedding(query);
      
      const client = await this.dbPool.connect();
      
      try {
        // Use cosine distance for similarity search
        const searchQuery = `
          SELECT 
            de.embedding_id,
            de.document_id,
            de.content_chunk,
            de.chunk_index,
            de.metadata,
            d.file_name,
            d.document_type,
            d.project_id,
            1 - (de.embedding <=> $1::vector) as similarity_score
          FROM document_embeddings de
          LEFT JOIN documents d ON de.document_id = d.document_id
          WHERE 1 - (de.embedding <=> $1::vector) > $2
          ORDER BY de.embedding <=> $1::vector
          LIMIT $3;
        `;

        const result = await client.query(searchQuery, [
          JSON.stringify(queryEmbedding),
          threshold,
          k
        ]);

        return result.rows.map(row => {
          // Handle metadata parsing safely
          let metadata = {};
          try {
            metadata = typeof row.metadata === 'string' ? JSON.parse(row.metadata || '{}') : (row.metadata || {});
          } catch (error) {
            console.warn('Failed to parse metadata:', error.message);
            metadata = {};
          }
          
          return {
            content: row.content_chunk,
            metadata: {
              ...metadata,
              document_id: row.document_id,
              file_name: row.file_name,
              document_type: row.document_type,
              project_id: row.project_id,
              chunk_index: row.chunk_index,
              source: row.document_type === 'procurement_quotes' ? 'procurement_quotes' : 'knowledge_base'
            },
            score: parseFloat(row.similarity_score),
            type: "vector"
          };
        });

      } finally {
        client.release();
      }
    } catch (error) {
      console.error("Vector similarity search failed:", error);
      throw error;
    }
  }

  // Keyword search in knowledge base
  keywordSearch(query, k) {
    const results = [];
    const queryLower = query.toLowerCase();
    const queryWords = queryLower.split(/\s+/);

    // Search through all knowledge base sections
    const searchSections = [
      { data: this.knowledgeBase.sourcing_workflows, type: "sourcing_workflow" },
      { data: this.knowledgeBase.vendor_categories, type: "vendor_info" },
      { data: this.knowledgeBase.procurement_templates, type: "template" },
      { data: this.knowledgeBase.compliance_requirements, type: "compliance" },
      { data: this.knowledgeBase.best_practices, type: "best_practice" }
    ];

    searchSections.forEach(section => {
      if (!section.data) return;

      section.data.forEach((item, index) => {
        let content = "";
        let metadata = { type: section.type, source: "knowledge_base" };

        if (section.type === "sourcing_workflow") {
          content = `${item.title}\n\n${item.content}`;
          metadata = { ...metadata, category: item.category, tags: item.tags };
        } else if (section.type === "vendor_info") {
          const specialties = item.specialties ? item.specialties.join(", ") : "N/A";
          content = `Vendor: ${item.name}\nCategory: ${item.category}\nSpecialties: ${specialties}\nTier: ${item.tier}\nPricing: ${item.typical_pricing}`;
          metadata = { ...metadata, vendor_name: item.name, category: item.category };
        } else if (section.type === "template") {
          content = `${item.name}\n\n${item.content}`;
          metadata = { ...metadata, category: item.category, tags: item.tags };
        } else if (section.type === "compliance") {
          content = `${item.regulation}\n\nRequirements: ${item.requirements}\nApplicable Threshold: ${item.applicable_threshold}`;
          metadata = { ...metadata, regulation: item.regulation };
        } else if (section.type === "best_practice") {
          content = `${item.practice}\n\n${item.description}`;
          metadata = { ...metadata, category: item.category };
        }

        // Calculate keyword match score (normalized to be comparable to vector scores)
        const contentLower = content.toLowerCase();
        const matchScore = queryWords.reduce((score, word) => {
          return score + (contentLower.includes(word) ? 1 : 0);
        }, 0) / queryWords.length;
        
        // Scale keyword scores to be more comparable to vector similarity scores (0-1 range)
        const scaledScore = matchScore * 0.1; // Scale down keyword scores

        if (matchScore > 0) {
          results.push({
            content,
            metadata,
            score: scaledScore,
            type: "keyword"
          });
        }
      });
    });

    return results.sort((a, b) => b.score - a.score).slice(0, k);
  }

  // Remove duplicates and rank results
  deduplicateAndRank(results) {
    const seen = new Set();
    const uniqueResults = [];

    results.forEach(result => {
      // Create a more specific deduplication key that includes document ID
      const contentHash = result.content.substring(0, 100);
      const sourceType = result.metadata.source || 'unknown';
      const docType = result.metadata.document_type || result.metadata.type || 'general';
      const docId = result.metadata.document_id || 'unknown';
      const chunkIndex = result.metadata.chunk_index || 0;
      
      // Use document ID and chunk index for more precise deduplication
      const key = `${sourceType}_${docId}_${chunkIndex}_${contentHash}`;
      
      if (!seen.has(key)) {
        seen.add(key);
        uniqueResults.push(result);
      }
    });

    // Sort by score (higher is better), but prioritize vector results over keyword
    return uniqueResults.sort((a, b) => {
      // First, prioritize vector results over keyword results
      if (a.type === 'vector' && b.type === 'keyword') return -1;
      if (a.type === 'keyword' && b.type === 'vector') return 1;
      
      // Then sort by score
      return (b.score || 0) - (a.score || 0);
    });
  }

  // Get context for a specific query with enhanced filtering
  async getContext(query, options = {}) {
    const {
      maxResults = 8,
      includePDFs = true,
      includeKnowledgeBase = true,
      companyFilter = null,
      batchFilter = null
    } = options;

    // Build filters
    const filters = {};
    if (companyFilter) {
      filters.companyName = companyFilter;
    }
    if (batchFilter) {
      filters.batch = batchFilter;
    }

    const results = await this.search(query, { 
      k: maxResults,
      filters,
      includePDFs,
      includeKnowledgeBase
    });
    
    return results.map((result, index) => ({
      content: result.content,
      metadata: result.metadata,
      source: result.metadata.source || "unknown",
      type: result.metadata.type || "general",
      score: result.score || 0
    }));
  }

  // Search specifically in PDF procurement quotes
  async searchProcurementQuotes(query, options = {}) {
    const {
      k = 5,
      companyFilter = null,
      batchFilter = null
    } = options;

    const filters = { source: "procurement_quotes" };
    if (companyFilter) {
      filters.companyName = companyFilter;
    }
    if (batchFilter) {
      filters.batch = batchFilter;
    }

    return await this.search(query, {
      k,
      filters,
      includePDFs: true,
      includeKnowledgeBase: false
    });
  }

  // Get company-specific information
  async getCompanyInfo(companyName) {
    const results = await this.searchProcurementQuotes(companyName, {
      k: 10,
      companyFilter: companyName
    });

    return {
      companyName,
      totalQuotes: results.length,
      batches: [...new Set(results.map(r => r.metadata.batch))],
      quoteNumbers: results.map(r => r.metadata.quoteNumber).filter(n => n),
      content: results.map(r => ({
        content: r.content,
        metadata: r.metadata,
        score: r.score
      }))
    };
  }

  // Get batch-specific information
  async getBatchInfo(batch) {
    const results = await this.searchProcurementQuotes("", {
      k: 50,
      batchFilter: batch
    });

    const companies = [...new Set(results.map(r => r.metadata.companyName))];
    
    return {
      batch,
      totalQuotes: results.length,
      companies,
      content: results.map(r => ({
        content: r.content,
        metadata: r.metadata,
        score: r.score
      }))
    };
  }

  // Add new knowledge to the system
  async addKnowledge(content, metadata = {}) {
    try {
      const client = await this.dbPool.connect();
      
      try {
        await client.query('BEGIN');

        // Generate embedding for the content
        const embedding = await this.generateEmbedding(content);
        
        // Create document record if document_id is not provided
        let documentId = metadata.document_id;
        if (!documentId) {
          documentId = `user_added_${Date.now()}`;
          
          const insertDocumentQuery = `
            INSERT INTO documents (document_id, document_type, file_name, metadata)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (document_id) DO NOTHING
          `;
          
          await client.query(insertDocumentQuery, [
            documentId,
            metadata.document_type || 'user_content',
            metadata.file_name || 'user_added_content',
            JSON.stringify(metadata)
          ]);
        }

        // Insert embedding
        const insertEmbeddingQuery = `
          INSERT INTO document_embeddings (document_id, content_chunk, embedding, chunk_index, metadata)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING embedding_id
        `;
        
        const result = await client.query(insertEmbeddingQuery, [
          documentId,
          content,
          JSON.stringify(embedding),
          metadata.chunk_index || 0,
          JSON.stringify({
            ...metadata,
            source: "user_added",
            timestamp: new Date().toISOString()
          })
        ]);

        await client.query('COMMIT');
        console.log("Knowledge added successfully");
        return result.rows[0].embedding_id;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      console.error("Failed to add knowledge:", error);
      throw error;
    }
  }

  // Get system statistics
  async getSystemStats() {
    try {
      const client = await this.dbPool.connect();
      
      try {
        const statsQuery = `
          SELECT 
            (SELECT COUNT(*) FROM document_embeddings) as total_embeddings,
            (SELECT COUNT(DISTINCT document_id) FROM document_embeddings) as unique_documents,
            (SELECT COUNT(*) FROM documents) as total_documents,
            (SELECT COUNT(*) FROM pinecone_migration) as migrated_vectors
        `;
        
        const result = await client.query(statsQuery);
        const stats = result.rows[0];
        
        return {
          totalEmbeddings: parseInt(stats.total_embeddings),
          uniqueDocuments: parseInt(stats.unique_documents),
          totalDocuments: parseInt(stats.total_documents),
          migratedVectors: parseInt(stats.migrated_vectors),
          embeddingModel: "text-embedding-3-small",
          dimensions: 1536,
          database: "PostgreSQL with pgvector"
        };
      } finally {
        client.release();
      }
    } catch (error) {
      console.error("Failed to get system stats:", error);
      return null;
    }
  }

  // Close database connection
  async close() {
    try {
      await this.dbPool.end();
      console.log('Database connection closed');
    } catch (error) {
      console.error('Error closing database connection:', error.message);
    }
  }
}

// Export class instead of instance to avoid early instantiation
export default PgVectorRAGSystem;
