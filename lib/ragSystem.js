// lib/ragSystem.js - Advanced RAG System for KIMI Sourcing Assistant
import { OpenAIEmbeddings } from "@langchain/openai";
import { PineconeStore } from "@langchain/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";
import { Document } from "langchain/document";
import fs from "fs";
import path from "path";

class KIMIRAGSystem {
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

  // Initialize the RAG system
  async initialize() {
    try {
      console.log("Initializing KIMI RAG System...");
      
      // Load knowledge base
      await this.loadKnowledgeBase();
      
      // Initialize vector store
      await this.initializeVectorStore();
      
      // Populate vector store if empty
      await this.populateVectorStore();
      
      console.log("KIMI RAG System initialized successfully");
      return true;
    } catch (error) {
      console.error("Failed to initialize RAG system:", error);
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

  // Convert knowledge base to documents for vector storage
  createDocumentsFromKnowledge() {
    const documents = [];

    // Process sourcing workflows
    if (this.knowledgeBase.sourcing_workflows) {
      this.knowledgeBase.sourcing_workflows.forEach((workflow, index) => {
        documents.push(new Document({
          pageContent: `${workflow.title}\n\n${workflow.content}`,
          metadata: {
            type: "sourcing_workflow",
            category: workflow.category,
            tags: workflow.tags,
            source: "knowledge_base",
            id: `workflow_${index}`
          }
        }));
      });
    }

    // Process vendor categories
    if (this.knowledgeBase.vendor_categories) {
      this.knowledgeBase.vendor_categories.forEach((category, catIndex) => {
        category.vendors.forEach((vendor, venIndex) => {
          const content = `Vendor: ${vendor.name}\nCategory: ${category.category}\nSpecialties: ${vendor.specialties.join(", ")}\nTier: ${vendor.tier}\nPricing: ${vendor.typical_pricing}`;
          documents.push(new Document({
            pageContent: content,
            metadata: {
              type: "vendor_info",
              category: category.category,
              vendor_name: vendor.name,
              tier: vendor.tier,
              source: "knowledge_base",
              id: `vendor_${catIndex}_${venIndex}`
            }
          }));
        });
      });
    }

    // Process procurement templates
    if (this.knowledgeBase.procurement_templates) {
      this.knowledgeBase.procurement_templates.forEach((template, index) => {
        documents.push(new Document({
          pageContent: `${template.name}\n\n${template.content}`,
          metadata: {
            type: "template",
            category: template.category,
            tags: template.tags,
            source: "knowledge_base",
            id: `template_${index}`
          }
        }));
      });
    }

    // Process compliance requirements
    if (this.knowledgeBase.compliance_requirements) {
      this.knowledgeBase.compliance_requirements.forEach((req, index) => {
        documents.push(new Document({
          pageContent: `${req.regulation}\n\nRequirements: ${req.requirements}\nApplicable Threshold: ${req.applicable_threshold}`,
          metadata: {
            type: "compliance",
            regulation: req.regulation,
            threshold: req.applicable_threshold,
            source: "knowledge_base",
            id: `compliance_${index}`
          }
        }));
      });
    }

    // Process best practices
    if (this.knowledgeBase.best_practices) {
      this.knowledgeBase.best_practices.forEach((practice, index) => {
        documents.push(new Document({
          pageContent: `${practice.practice}\n\n${practice.description}`,
          metadata: {
            type: "best_practice",
            category: practice.category,
            source: "knowledge_base",
            id: `practice_${index}`
          }
        }));
      });
    }

    return documents;
  }

  // Populate vector store with knowledge base
  async populateVectorStore() {
    try {
      // Check if vector store is already populated
      const testQuery = "sourcing workflow";
      console.log("Testing if vector store is already populated...");
      
      try {
        const existingResults = await this.vectorStore.similaritySearch(testQuery, 1);
        console.log(`Found ${existingResults.length} existing results`);
        
        if (existingResults.length > 0) {
          console.log("Vector store already populated, skipping ingestion");
          return;
        }
      } catch (searchError) {
        console.log("Vector store appears to be empty or error occurred:", searchError.message);
      }

      console.log("Populating vector store with knowledge base...");
      const documents = this.createDocumentsFromKnowledge();
      
      if (documents.length === 0) {
        console.log("No documents to ingest");
        return;
      }

      console.log(`Creating ${documents.length} documents for ingestion`);
      
      // Add documents to vector store
      await this.vectorStore.addDocuments(documents);
      console.log(`Successfully ingested ${documents.length} documents into vector store`);
    } catch (error) {
      console.error("Failed to populate vector store:", error);
    }
  }

  // Enhanced search with multiple strategies
  async search(query, options = {}) {
    const {
      k = 8,
      filters = {},
      searchType = "hybrid"
    } = options;

    try {
      let results = [];
      console.log(`Starting RAG search for: "${query}" with type: ${searchType}`);

      if (searchType === "hybrid" || searchType === "vector") {
        console.log("Performing vector similarity search...");
        try {
          const vectorResults = await this.vectorStore.similaritySearch(query, k, filters);
          console.log(`Vector search returned ${vectorResults.length} results`);
          results = results.concat(vectorResults.map(doc => ({
            content: doc.pageContent,
            metadata: doc.metadata,
            score: 1.0, // Pinecone doesn't return scores by default
            type: "vector"
          })));
        } catch (vectorError) {
          console.error("Vector search failed:", vectorError.message);
        }
      }

      if (searchType === "hybrid" || searchType === "keyword") {
        console.log("Performing keyword search...");
        const keywordResults = this.keywordSearch(query, k);
        console.log(`Keyword search returned ${keywordResults.length} results`);
        results = results.concat(keywordResults);
      }

      // Remove duplicates and rank results
      const uniqueResults = this.deduplicateAndRank(results);
      
      console.log(`RAG search completed: ${uniqueResults.length} results for "${query}"`);
      return uniqueResults.slice(0, k);
    } catch (error) {
      console.error("RAG search failed:", error);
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
        let metadata = { type: section.type, source: "keyword_search" };

        if (section.type === "sourcing_workflow") {
          content = `${item.title}\n\n${item.content}`;
          metadata = { ...metadata, category: item.category, tags: item.tags };
        } else if (section.type === "vendor_info") {
          content = `Vendor: ${item.name}\nCategory: ${item.category}\nSpecialties: ${item.specialties.join(", ")}\nTier: ${item.tier}\nPricing: ${item.typical_pricing}`;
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

  // Get context for a specific query
  async getContext(query, maxResults = 8) {
    const results = await this.search(query, { k: maxResults });
    
    return results.map((result, index) => ({
      content: result.content,
      metadata: result.metadata,
      source: result.metadata.source || "unknown",
      type: result.metadata.type || "general"
    }));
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
}

// Export singleton instance
const ragSystem = new KIMIRAGSystem();
export default ragSystem;
