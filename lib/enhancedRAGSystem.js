// lib/enhancedRAGSystem.js - Enhanced RAG System with PDF Integration
import { OpenAIEmbeddings } from "@langchain/openai";
import { PineconeStore } from "@langchain/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";
import { Document } from "langchain/document";
import fs from "fs";
import path from "path";

class EnhancedRAGSystem {
  constructor() {
    this.embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: "text-embedding-ada-002",
    });

    this.pinecone = new Pinecone({ 
      apiKey: process.env.PINECONE_API_KEY 
    });

    this.indexName = process.env.PINECONE_INDEX_NAME || "kimibot";
    this.namespace = process.env.PINECONE_NAMESPACE || "default";
    this.vectorStore = null;
    this.knowledgeBase = null;
  }

  // Initialize the enhanced RAG system
  async initialize() {
    try {
      console.log("Initializing Enhanced RAG System...");
      
      // Load knowledge base
      await this.loadKnowledgeBase();
      
      // Initialize vector store
      await this.initializeVectorStore();
      
      console.log("Enhanced RAG System initialized successfully");
      return true;
    } catch (error) {
      console.error("Failed to initialize enhanced RAG system:", error);
      return false;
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
      this.knowledgeBase = { sourcing_workflows: [], vendor_categories: [], procurement_templates: [], compliance_requirements: [], best_practices: [] };
    }
  }

  // Initialize Pinecone vector store
  async initializeVectorStore() {
    try {
      const pineconeIndex = this.pinecone.Index(this.indexName);
      this.vectorStore = await PineconeStore.fromExistingIndex(this.embeddings, {
        pineconeIndex,
        namespace: this.namespace,
      });
      console.log("Vector store initialized successfully");
    } catch (error) {
      console.error("Failed to initialize vector store:", error);
      throw error;
    }
  }

  // Enhanced search with PDF integration
  async search(query, options = {}) {
    const {
      k = 8,
      filters = {},
      searchType = "hybrid",
      includePDFs = true,
      includeKnowledgeBase = true
    } = options;

    try {
      let results = [];
      console.log(`Starting enhanced RAG search for: "${query}"`);

      // Vector search in Pinecone (includes PDFs and knowledge base)
      if (searchType === "hybrid" || searchType === "vector") {
        console.log("Performing vector similarity search...");
        try {
          const vectorResults = await this.vectorStore.similaritySearch(query, k, filters);
          console.log(`Vector search returned ${vectorResults.length} results`);
          
          results = results.concat(vectorResults.map(doc => ({
            content: doc.pageContent,
            metadata: doc.metadata,
            score: 1.0,
            type: "vector",
            source: doc.metadata.source || "unknown"
          })));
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
      
      console.log(`Enhanced RAG search completed: ${filteredResults.length} results for "${query}"`);
      return filteredResults.slice(0, k);
    } catch (error) {
      console.error("Enhanced RAG search failed:", error);
      return [];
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

        // Calculate keyword match score
        const contentLower = content.toLowerCase();
        const matchScore = queryWords.reduce((score, word) => {
          return score + (contentLower.includes(word) ? 1 : 0);
        }, 0) / queryWords.length;

        if (matchScore > 0) {
          results.push({
            content,
            metadata,
            score: matchScore,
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
      const key = `${result.metadata.type}_${result.content.substring(0, 100)}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueResults.push(result);
      }
    });

    // Sort by score (higher is better)
    return uniqueResults.sort((a, b) => (b.score || 0) - (a.score || 0));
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
      const document = new Document({
        pageContent: content,
        metadata: {
          ...metadata,
          source: "user_added",
          timestamp: new Date().toISOString()
        }
      });

      await this.vectorStore.addDocuments([document]);
      console.log("Knowledge added successfully");
      return true;
    } catch (error) {
      console.error("Failed to add knowledge:", error);
      return false;
    }
  }

  // Get system statistics
  async getSystemStats() {
    try {
      // This would require additional Pinecone queries to get accurate counts
      // For now, return basic info
      return {
        indexName: this.indexName,
        namespace: this.namespace,
        embeddingModel: "text-embedding-ada-002",
        dimensions: 1536
      };
    } catch (error) {
      console.error("Failed to get system stats:", error);
      return null;
    }
  }
}

// Export class instead of instance to avoid early instantiation
export default EnhancedRAGSystem;
