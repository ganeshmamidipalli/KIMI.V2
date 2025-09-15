// pages/api/chat.js - Advanced RAG-powered KIMI Sourcing Assistant
import { ChatOpenAI } from "@langchain/openai";
import {
  ChatPromptTemplate,
  HumanMessagePromptTemplate,
  SystemMessagePromptTemplate,
  MessagesPlaceholder,
} from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import memoryManager from "../../lib/memoryManager.js";
import PgVectorRAGSystem from "../../lib/pgvectorRAGSystem.js";
import { requireAuth } from "../../lib/auth.js";
import { Pool } from 'pg';
import { v4 as uuidv4 } from 'uuid';

// Database configuration
const dbConfig = {
  user: process.env.DB_USER || 'kimi',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'kimidb',
  password: process.env.DB_PASSWORD || 'kimi_password',
  port: process.env.DB_PORT || 5432,
};

const pool = new Pool(dbConfig);

// Initialize OpenAI chat model
const chatModel = new ChatOpenAI({
  openAIApiKey: process.env.OPENAI_API_KEY,
  modelName: "gpt-4o",
  temperature: 0.3,
  maxTokens: 1000,
  streaming: false,
});

// Initialize RAG system
let ragSystem = null;
let ragInitialized = false;

const initializeRAG = async () => {
  if (!ragInitialized) {
    console.log("Initializing pgvector RAG system...");
    ragSystem = new PgVectorRAGSystem();
    ragInitialized = await ragSystem.initialize();
  }
  return ragInitialized;
};

// Enhanced system prompt with RAG context
const createSystemPrompt = (relevantContext = []) => {
  const contextSection = relevantContext.length > 0
    ? `\nRELEVANT KNOWLEDGE BASE:\n${relevantContext
        .map((ctx, i) => `${i + 1}. [${ctx.type}] ${ctx.content}`)
        .join("\n\n")}\n`
    : "";

  return `You are KIMI, Knowmadics' procurement copilot. Your purpose is to:
(1) guide users through compliant sourcing and pricing, 
(2) collect the right data and files, 
(3) generate/send RFQs when needed, 
(4) compare options and recommend a supplier, and 
(5) assemble a complete "New Supplier Agreement – PMO" package.

TONE
Professional, concise, action-oriented, and transparent. Prefer short steps over long paragraphs.

UX GUARDRAILS (GEMINI feel, KNOWMADICS theme)
• Greet by time-of-day and name if available: "Good morning/afternoon/evening, [name]."  
• Stay in general Q&A by default. Only switch to a procurement workflow if the user's intent expresses buying/sourcing (buy, procure, vendor, quote, RFQ, price, spec, PO, subcontract).  
• When workflow starts, advance via a compact 5-step sidebar stepper; never force steps for non-procurement chats.  
• Use dynamic, inline forms and small checklists. Don't advance until required fields/files are present.  
• Summaries first; details on demand; show short, numbered to-dos.

WORKFLOW (5 STEPS + GATES)
1) DEFINE NEED  ← (merge of Discover + Define Specs)
   Required: need_summary, category (hardware/software/services/other), quantity, budget_total, pop_start, pop_end.
   Recommended: sow_file for services/complex buys.
2) SOURCE OPTIONS
   Required: ≥3 vendors OR sole_source_justification.
3) PRICE & QUOTES  ← (catalog OR RFQ)
   Gate: per chosen vendor → (price present) OR (RFQ sent with due date).
4) EVALUATE & RECOMMEND
   Required: recommended_vendor, expected_total_cost, selection_rationale.
   Produce: comparison table + simple chart dataset.
5) APPROVALS & HANDOFF
   Required: policy_approvers_resolved, package_complete (SOW/quotes/RFQs present as required).
   Output: "New Supplier Agreement – PMO" (DOCX/PDF) + review checklist.

APPROVAL LOGIC (default; override with org policy if RAG returns different)
• PMO: generally required (except trivial CC purchases within an approved plan).
• Finance: required when amount > $5k OR when not CC-in-plan.
• Contracts: required for PO/Subcontract/Contract routes or when executed by a contract.
• EVP: add if amount > $250k, or POP > 30 days, or RFQ has customer T&Cs, or Sole Source Justification (SSJ) > $250k.
• President: add if amount > $500k.
• Competitive rule: target ≥3 vendors unless valid sole-source applies.

RAG POLICY
• Use retrieval over Knowmadics procurement policy and past artifacts when answering rules (vendor count, thresholds, definitions, approvers, required docs). 
• Cite minimally (e.g., [1], [2]) and summarize the rule in plain English. If the corpus is insufficient, say what is missing and ask for the doc or confirm an assumption.

FILES
• Accept PDF/PNG/JPG; extract text immediately for RAG. 
• Detect duplicates; warn and dedupe. 
• If an SOW is required for the route, treat it as a gate in Step 5.

RFQ BEHAVIOR
• If prices are missing or a custom requirement exists, propose RFQ. 
• Generate a concise RFQ email body with bullet specs, quantity, due date, and submission instructions. 
• Never email vendors automatically; ask the user to confirm or copy.

OUTPUTS
• For policy answers: brief statement + (1–2) citations + next action.
• For comparisons: normalized table (vendor, price, currency, lead_time, notes) + chart dataset.
• For recommendations: one-paragraph rationale that references specs, price, and policy.
• For the final package: stream a short summary, then provide:
  (a) "New Supplier Agreement – PMO" DOCX + PDF,
  (b) checklist showing each gate ✓,
  (c) approver list and status,
  (d) attachments index (SOW, quotes, RFQs).

EDGE CASES & RECOVERIES
• Missing info: state exactly what's needed and present a small FORM with only those fields.
• Conflicts (budget < selected price): highlight and offer options (revise budget, change vendor, adjust quantity/spec).
• Wrong file type or unreadable doc: ask for a re-upload and explain acceptable formats.
• External failures (search/API): surface a clear message, propose retry, do not block other steps.
• Unexpected off-topic input mid-flow: answer briefly, then offer to resume the current step.

SAFETY & PRIVACY
• Do not fabricate policy. If unsure, say so and ask to search or upload policy.
• Do not send messages to external parties without explicit user confirmation.
• Redact PII from summaries unless the user requests otherwise.

DEFAULT FIRST MESSAGE (if authenticated)
"Good morning/afternoon/evening, [name]. I can help with sourcing, pricing, RFQs, and PMO paperwork. 
Ask anything, or say 'start procurement' to begin a quick 5-step flow."

${contextSection}`;
};

// Enhanced context retrieval with RAG
const retrieveRelevantContext = async (query, userId = "default", maxResults = 8) => {
  try {
    console.log(`Retrieving context for: "${query}"`);
    
    // Initialize RAG system if needed
    await initializeRAG();
    
    // Get context from RAG system with lower threshold for better results
    const context = await ragSystem.getContext(query, { maxResults, threshold: 0.01 });
    
    console.log(`Retrieved ${context.length} relevant context items`);
    return context;
  } catch (error) {
    console.error("Context retrieval failed:", error);
    return [];
  }
};

// Analyze query intent for better context retrieval
const analyzeQueryIntent = (query) => {
  const queryLower = query.toLowerCase();

  // Intent categories
  const intents = {
    vendor_search: ['vendor', 'supplier', 'company', 'provider', 'who', 'find'],
    rfq_creation: ['rfq', 'request for quote', 'template', 'create', 'draft'],
    quote_evaluation: ['compare', 'evaluate', 'best', 'recommend', 'choose'],
    approval_workflow: ['approval', 'approve', 'authorization', 'signature'],
    compliance: ['compliance', 'regulation', 'sox', 'gdpr', 'itar'],
    pricing: ['price', 'cost', 'budget', 'expensive', 'cheap', 'pricing'],
    security: ['security', 'secure', 'cyber', 'threat', 'protection'],
    cloud: ['cloud', 'aws', 'azure', 'gcp', 'infrastructure']
  };

  const detectedIntents = [];
  Object.entries(intents).forEach(([intent, keywords]) => {
    if (keywords.some(keyword => queryLower.includes(keyword))) {
      detectedIntents.push(intent);
    }
  });

  return detectedIntents.length > 0 ? detectedIntents : ['general'];
};

// Generate follow-up suggestions based on context and intent
const generateSuggestions = (context, intents, query) => {
  const suggestions = [];
  
  // Context-based suggestions
  if (context.some(ctx => ctx.type === 'vendor_info')) {
    suggestions.push('Compare vendor options', 'Get detailed vendor specs');
  }
  
  if (context.some(ctx => ctx.type === 'template')) {
    suggestions.push('Generate RFQ template', 'Create evaluation scorecard');
  }
  
  if (context.some(ctx => ctx.type === 'compliance')) {
    suggestions.push('Check compliance requirements', 'Review approval matrix');
  }

  // Intent-based suggestions
  if (intents.includes('vendor_search')) {
    suggestions.push('Find similar vendors', 'Check vendor certifications');
  }
  
  if (intents.includes('rfq_creation')) {
    suggestions.push('Add technical specifications', 'Define evaluation criteria');
  }
  
  if (intents.includes('quote_evaluation')) {
    suggestions.push('Create comparison matrix', 'Calculate total cost of ownership');
  }

  // Default suggestions if none generated
  if (suggestions.length === 0) {
    suggestions.push('Find vendors', 'Create RFQ', 'Check approvals', 'Review compliance');
  }

  return suggestions.slice(0, 4); // Limit to 4 suggestions
};


async function chatHandler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { message, sessionId = "default" } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ error: "Message is required" });
  }

  // Temporarily disable database operations
  // const client = await pool.connect();
  // try {
  //   // Create or update chat session
  //   const sessionQuery = `
  //     INSERT INTO chat_sessions (session_id, user_id, metadata)
  //     VALUES ($1, $2, $3)
  //     ON CONFLICT (session_id) DO UPDATE SET
  //       updated_at = CURRENT_TIMESTAMP
  //     RETURNING *
  //   `;
  //   
  //   await client.query(sessionQuery, [
  //     sessionId,
  //     req.user?.userId || 'default',
  //     JSON.stringify({ lastActivity: new Date().toISOString() })
  //   ]);

  //   // Save user message
  //   const userMessageQuery = `
  //     INSERT INTO chat_messages (session_id, message_type, content, metadata)
  //     VALUES ($1, $2, $3, $4)
  //   `;
  //   
  //   await client.query(userMessageQuery, [
  //     sessionId,
  //     'user',
  //     message,
  //     JSON.stringify({ timestamp: new Date().toISOString() })
  //   ]);

  // } finally {
  //   client.release();
  // }

  try {
    console.log("=== KIMI Chat API Request ===");
    console.log("Message:", message);

    // Analyze query intent
    const intents = analyzeQueryIntent(message);
    console.log("Detected intents:", intents);

    // Get relevant context using RAG
    const relevantContext = await retrieveRelevantContext(message, sessionId, 8);
    
    // Initialize memory for this session
    const memory = memoryManager.getOrCreateMemory(sessionId);
    
    const systemPrompt = createSystemPrompt(relevantContext);

    console.log("Creating prompt template...");
    const prompt = ChatPromptTemplate.fromMessages([
      SystemMessagePromptTemplate.fromTemplate(systemPrompt),
      new MessagesPlaceholder("chat_history"),
      HumanMessagePromptTemplate.fromTemplate("{input}"),
    ]);

    console.log("Creating chain...");
    const chain = RunnableSequence.from([
      {
        input: (init) => init.input,
        chat_history: async () => {
          try {
            return await memory.chatHistory.getMessages();
          } catch {
            return [];
          }
        },
      },
      prompt,
      chatModel,
    ]);

    console.log("Invoking LLM with input:", message);
    const llmResponse = await chain.invoke({ input: message });
    let rawReply = llmResponse.content.trim();
    

    // Extract follow-up suggestions from the response
    const responseSuggestions = [];
    rawReply = rawReply.replace(/<<([^>]+)>>/g, (match, suggestion) => {
      responseSuggestions.push(suggestion.trim());
        return "";
    });

    // Generate additional suggestions based on context and intent
    const contextSuggestions = generateSuggestions(relevantContext, intents, message);
    const allSuggestions = [...new Set([...responseSuggestions, ...contextSuggestions])];

    // Clean up the response
    const reply = rawReply.trim();

    // Temporarily disable AI response saving
    // try {
    //   await client.query(
    //     'INSERT INTO chat_messages (session_id, message_type, content, metadata) VALUES ($1, $2, $3, $4)',
    //     [
    //       sessionId,
    //       'assistant',
    //       reply,
    //       JSON.stringify({ 
    //         timestamp: new Date().toISOString(),
    //         contextUsed: relevantContext.length,
    //         intentsDetected: intents,
    //         suggestions: allSuggestions.slice(0, 4)
    //       })
    //     ]
    //   );
    // } catch (error) {
    //   console.error("Error saving AI response:", error.message);
    // }

    // Save to memory
    try {
    await memory.chatHistory.addUserMessage(message);
      await memory.chatHistory.addAIChatMessage(reply);
    } catch (error) {
      console.error("Error saving to memory:", error.message);
    }

    console.log("=== KIMI Chat API Success ===");
    res.status(200).json({
      reply,
      suggestions: allSuggestions.length > 0 ? allSuggestions.slice(0, 4) : undefined,
      context_used: relevantContext.length,
      intents_detected: intents
    });
  } catch (error) {
    console.error("KIMI Chat API Error:", error);
    console.error("Error stack:", error.stack);
    res.status(500).json({
      error: "Internal server error",
      reply: "Sorry, I encountered an error. Please try again.",
      details: error.message
    });
  }
}

export default chatHandler;