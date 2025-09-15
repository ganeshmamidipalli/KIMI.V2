// lib/memoryManager.js
import { BufferMemory } from "langchain/memory";
import { ChatMessageHistory } from "langchain/memory";

class MemoryManager {
  constructor() {
    this.sessions = new Map();
    this.maxSessions = 100; // Prevent memory leaks
    this.cleanupInterval = 60 * 60 * 1000; // 1 hour cleanup
    this.sessionTimeout = 24 * 60 * 60 * 1000; // 24 hours session timeout
    
    // Start cleanup interval
    this.startCleanup();
  }

  /**
   * Get or create memory for a session
   */
  getOrCreateMemory(sessionId) {
    if (!this.sessions.has(sessionId)) {
      // Check if we're at max capacity
      if (this.sessions.size >= this.maxSessions) {
        this.cleanupOldSessions();
      }

      const chatHistory = new ChatMessageHistory();
      const memory = new BufferMemory({
        chatHistory,
        returnMessages: true,
        inputKey: "input",
        outputKey: "output",
        memoryKey: "chat_history",
        maxTokenLimit: 2000, // Limit memory size
      });

      this.sessions.set(sessionId, {
        memory,
        createdAt: Date.now(),
        lastAccessed: Date.now(),
      });
    } else {
      // Update last accessed time
      this.sessions.get(sessionId).lastAccessed = Date.now();
    }

    return this.sessions.get(sessionId).memory;
  }

  /**
   * Clear memory for a specific session
   */
  clearSession(sessionId) {
    return this.sessions.delete(sessionId);
  }

  /**
   * Get session information
   */
  getSessionInfo(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    return {
      sessionId,
      createdAt: session.createdAt,
      lastAccessed: session.lastAccessed,
      messageCount: session.memory.chatHistory?.messages?.length || 0,
    };
  }

  /**
   * Get all active sessions
   */
  getAllSessions() {
    const sessions = [];
    for (const [sessionId, session] of this.sessions.entries()) {
      sessions.push({
        sessionId,
        createdAt: session.createdAt,
        lastAccessed: session.lastAccessed,
        messageCount: session.memory.chatHistory?.messages?.length || 0,
      });
    }
    return sessions;
  }

  /**
   * Clean up old sessions
   */
  cleanupOldSessions() {
    const now = Date.now();
    const sessionsToDelete = [];

    for (const [sessionId, session] of this.sessions.entries()) {
      if (now - session.lastAccessed > this.sessionTimeout) {
        sessionsToDelete.push(sessionId);
      }
    }

    // Remove oldest sessions if still at capacity
    if (sessionsToDelete.length === 0 && this.sessions.size >= this.maxSessions) {
      const sortedSessions = Array.from(this.sessions.entries())
        .sort(([,a], [,b]) => a.lastAccessed - b.lastAccessed);
      
      const toRemove = Math.floor(this.maxSessions * 0.2); // Remove 20%
      for (let i = 0; i < toRemove; i++) {
        sessionsToDelete.push(sortedSessions[i][0]);
      }
    }

    sessionsToDelete.forEach(sessionId => {
      this.sessions.delete(sessionId);
    });

    console.log(`Cleaned up ${sessionsToDelete.length} old sessions`);
    return sessionsToDelete.length;
  }

  /**
   * Start automatic cleanup
   */
  startCleanup() {
    setInterval(() => {
      this.cleanupOldSessions();
    }, this.cleanupInterval);
  }

  /**
   * Get memory statistics
   */
  getStats() {
    return {
      totalSessions: this.sessions.size,
      maxSessions: this.maxSessions,
      oldestSession: Math.min(...Array.from(this.sessions.values()).map(s => s.createdAt)),
      newestSession: Math.max(...Array.from(this.sessions.values()).map(s => s.createdAt)),
    };
  }
}

// Singleton instance
const memoryManager = new MemoryManager();

export default memoryManager;