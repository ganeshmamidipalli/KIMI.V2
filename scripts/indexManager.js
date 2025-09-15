// scripts/indexManager.js
import { initializePineconeIndex, getIndexStats, deleteDocuments } from '../lib/vectorUtils.js';
import { Pinecone } from '@pinecone-database/pinecone';

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

const PINECONE_INDEX_NAME = process.env.PINECONE_INDEX_NAME || "ganesh";

class IndexManager {
  
  async createIndex() {
    console.log('🚀 Creating Pinecone index...');
    try {
      await initializePineconeIndex();
      console.log('✅ Index created successfully!');
    } catch (error) {
      console.error('❌ Failed to create index:', error);
      throw error;
    }
  }
  
  async deleteIndex() {
    console.log('Deleting Pinecone index...');
    try {
      await pinecone.deleteIndex(PINECONE_INDEX_NAME);
      console.log('✅ Index deleted successfully!');
    } catch (error) {
      console.error('❌ Failed to delete index:', error);
      throw error;
    }
  }
  
  async clearIndex(namespace = "default") {
    console.log(`🧹 Clearing all documents from namespace: ${namespace}`);
    try {
      await deleteDocuments({}, namespace);
      console.log('✅ Index cleared successfully!');
    } catch (error) {
      console.error('❌ Failed to clear index:', error);
      throw error;
    }
  }
  
  async getStats() {
    console.log('📊 Getting index statistics...');
    try {
      const stats = await getIndexStats();
      console.log('Index Statistics:');
      console.log(`- Total vectors: ${stats.totalVectorCount}`);
      console.log(`- Dimension: ${stats.dimension}`);
      console.log(`- Namespaces: ${Object.keys(stats.namespaces || {}).join(', ')}`);
      
      if (stats.namespaces) {
        Object.entries(stats.namespaces).forEach(([ns, nsStats]) => {
          console.log(`  - ${ns}: ${nsStats.vectorCount} vectors`);
        });
      }
      
      return stats;
    } catch (error) {
      console.error('❌ Failed to get stats:', error);
      throw error;
    }
  }
  
  async listIndexes() {
    console.log('📋 Listing all indexes...');
    try {
      const indexList = await pinecone.listIndexes();
      console.log('Available indexes:');
      indexList.indexes?.forEach(index => {
        console.log(`- ${index.name} (${index.dimension}d, ${index.metric})`);
      });
      return indexList;
    } catch (error) {
      console.error('❌ Failed to list indexes:', error);
      throw error;
    }
  }
}

// CLI interface
const manager = new IndexManager();

const command = process.argv[2];
const arg = process.argv[3];

if (import.meta.url === `file://${process.argv[1]}`) {
  switch (command) {
    case 'create':
      manager.createIndex();
      break;
      
    case 'delete':
      manager.deleteIndex();
      break;
      
    case 'clear':
      manager.clearIndex(arg);
      break;
      
    case 'stats':
      manager.getStats();
      break;
      
    case 'list':
      manager.listIndexes();
      break;
      
    default:
      console.log(`
📚 Index Manager - Usage:

  node scripts/indexManager.js <command> [args]

Commands:
  create          Create new Pinecone index
  delete          Delete the current index
  clear [ns]      Clear all documents (default namespace: "default")
  stats           Show index statistics
  list            List all available indexes

Examples:
  node scripts/indexManager.js create
  node scripts/indexManager.js stats
  node scripts/indexManager.js clear default
      `);
  }
}