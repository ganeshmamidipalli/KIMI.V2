// scripts/syncProfileData.js - Fixed dotenv loading
const path = require('path');

// Load environment variables from .env.local (same as Next.js does)
require('dotenv').config({ path: path.join(process.cwd(), '.env.local') });

const fs = require('fs');

// Cohere Embeddings class (free tier available)
class CohereEmbeddings {
  constructor() {
    this.apiKey = process.env.COHERE_API_KEY;
    this.modelName = "embed-english-light-v3.0";
    this.baseURL = "https://api.cohere.ai/v1/embed";
    this.dimension = 384; // embed-english-light-v3.0 dimension
  }

  async embedDocuments(texts) {
    console.log(`   Embedding ${texts.length} documents...`);
    const embeddings = [];
    
    // Process in batches
    const batchSize = 96; // Cohere limit
    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const batchNum = Math.floor(i / batchSize) + 1;
      const totalBatches = Math.ceil(texts.length / batchSize);
      
      try {
        console.log(`   Processing batch ${batchNum}/${totalBatches}`);
        const batchEmbeddings = await this._embedBatch(batch);
        embeddings.push(...batchEmbeddings);
        console.log(`   ✅ Batch ${batchNum} completed`);
        
        if (i + batchSize < texts.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      } catch (error) {
        console.error(`   ❌ Batch ${batchNum} failed:`, error.message);
        // Add zero vectors for failed batch
        const zeroVector = new Array(this.dimension).fill(0);
        for (let j = 0; j < batch.length; j++) {
          embeddings.push(zeroVector);
        }
      }
    }
    
    console.log(`   ✅ Embedding complete: ${embeddings.length} vectors generated`);
    return embeddings;
  }

  async embedQuery(text) {
    try {
      const embeddings = await this._embedBatch([text]);
      return embeddings[0];
    } catch (error) {
      console.error('Error embedding query:', error);
      return new Array(this.dimension).fill(0);
    }
  }

  async _embedBatch(texts) {
    const maxRetries = 3;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        console.log(`     API call attempt ${attempt + 1}/${maxRetries}`);
        
        const response = await fetch(this.baseURL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: this.modelName,
            texts: texts,
            input_type: "search_document"
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Cohere API error ${response.status}: ${errorText}`);
        }

        const data = await response.json();
        console.log(`     ✅ API response received`);
        
        if (data.embeddings && Array.isArray(data.embeddings)) {
          console.log(`     Embeddings dimension: ${data.embeddings[0]?.length}`);
          return data.embeddings;
        }
        
        throw new Error('Unexpected response format from Cohere');
        
      } catch (error) {
        console.error(`     Attempt ${attempt + 1} failed:`, error.message);
        if (attempt === maxRetries - 1) throw error;
        
        const waitTime = Math.pow(2, attempt) * 1000;
        console.log(`     Retrying in ${waitTime}ms...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
  }
}

const createProjectContent = (project, index) => {
  const parts = [`Project: ${project.title || `Project ${index + 1}`}`];
  
  if (project.description) parts.push(`Description: ${project.description}`);
  if (project.technologies && Array.isArray(project.technologies)) {
    parts.push(`Technologies: ${project.technologies.join(', ')}`);
  }
  if (project.impact) parts.push(`Impact: ${project.impact}`);
  if (project.link) parts.push(`Project Link: ${project.link}`);
  if (project.github) parts.push(`GitHub: ${project.github}`);
  
  return parts.join('\n');
};

const createResearchContent = (research, index) => {
  const parts = [`Research: ${research.title || `Research ${index + 1}`}`];
  
  if (research.description) parts.push(`Description: ${research.description}`);
  if (research.venue) parts.push(`Venue: ${research.venue}`);
  if (research.status) parts.push(`Status: ${research.status}`);
  if (research.link) parts.push(`Research Link: ${research.link}`);
  
  return parts.join('\n');
};

const processProfileData = (profile, metadata = {}) => {
  console.log('Processing profile data into documents...');
  const documents = [];
  
  // Process projects
  if (profile.projects) {
    console.log(`Processing ${profile.projects.length} projects...`);
    profile.projects.forEach((project, index) => {
      const content = createProjectContent(project, index);
      if (content) {
        documents.push({
          pageContent: content,
          metadata: { 
            ...metadata, 
            section: 'projects', 
            type: 'project',
            index,
            title: project.title || `Project ${index + 1}`
          }
        });
      }
    });
  }
  
  // Process research
  if (profile.research) {
    console.log(`Processing ${profile.research.length} research items...`);
    profile.research.forEach((research, index) => {
      const content = createResearchContent(research, index);
      if (content) {
        documents.push({
          pageContent: content,
          metadata: { 
            ...metadata, 
            section: 'research', 
            type: 'research',
            index,
            title: research.title || `Research ${index + 1}`
          }
        });
      }
    });
  }
  
  // Process work experience
  if (profile.work_experience) {
    console.log(`Processing ${profile.work_experience.length} work experiences...`);
    profile.work_experience.forEach((job, index) => {
      const parts = [`Work Experience: ${job.position || `Position ${index + 1}`}`];
      
      if (job.company) parts.push(`Company: ${job.company}`);
      if (job.duration) parts.push(`Duration: ${job.duration}`);
      if (job.location) parts.push(`Location: ${job.location}`);
      if (job.responsibilities && Array.isArray(job.responsibilities)) {
        parts.push(`Responsibilities: ${job.responsibilities.join('; ')}`);
      }
      if (job.achievements && Array.isArray(job.achievements)) {
        parts.push(`Achievements: ${job.achievements.join('; ')}`);
      }
      if (job.technologies_used && Array.isArray(job.technologies_used)) {
        parts.push(`Technologies Used: ${job.technologies_used.join(', ')}`);
      }
      
      const content = parts.join('\n');
      if (content) {
        documents.push({
          pageContent: content,
          metadata: { 
            ...metadata, 
            section: 'work_experience', 
            type: 'job',
            index,
            company: job.company || `Job ${index + 1}`
          }
        });
      }
    });
  }
  
  // Process technical skills
  if (profile.technical_skills) {
    console.log('Processing technical skills...');
    const skillSections = [];
    Object.entries(profile.technical_skills).forEach(([category, skills]) => {
      if (Array.isArray(skills) && skills.length > 0) {
        skillSections.push(`${category.replace(/_/g, ' ').toUpperCase()}: ${skills.join(', ')}`);
      }
    });
    
    if (skillSections.length > 0) {
      const content = `Technical Skills:\n${skillSections.join('\n')}`;
      documents.push({
        pageContent: content,
        metadata: { 
          ...metadata, 
          section: 'technical_skills', 
          type: 'skills'
        }
      });
    }
  }
  
  // Process domain knowledge
  if (profile.domain_knowledge && Array.isArray(profile.domain_knowledge)) {
    console.log('Processing domain knowledge...');
    const content = `Domain Knowledge: ${profile.domain_knowledge.join(', ')}`;
    documents.push({
      pageContent: content,
      metadata: { 
        ...metadata, 
        section: 'domain_knowledge', 
        type: 'domains'
      }
    });
  }
  
  // Process education
  if (profile.education) {
    console.log('Processing education...');
    const eduParts = ['Education:'];
    
    if (profile.education.current) {
      const current = profile.education.current;
      eduParts.push(`Current: ${current.degree} at ${current.institution}`);
      if (current.expected_graduation) eduParts.push(`Expected Graduation: ${current.expected_graduation}`);
      if (current.gpa) eduParts.push(`GPA: ${current.gpa}`);
      if (current.relevant_coursework) eduParts.push(`Coursework: ${current.relevant_coursework.join(', ')}`);
    }
    
    if (profile.education.undergraduate) {
      const undergrad = profile.education.undergraduate;
      eduParts.push(`Undergraduate: ${undergrad.degree} at ${undergrad.institution}, ${undergrad.graduation_year}`);
    }
    
    if (profile.education.certifications) {
      eduParts.push('Certifications:');
      profile.education.certifications.forEach(cert => {
        eduParts.push(`${cert.name} from ${cert.issuer} (${cert.year})`);
      });
    }
    
    documents.push({
      pageContent: eduParts.join('\n'),
      metadata: { 
        ...metadata, 
        section: 'education', 
        type: 'education'
      }
    });
  }
  
  // Process personal info
  if (profile.personal_info) {
    console.log('Processing personal info...');
    const info = profile.personal_info;
    const parts = ['Personal Information:'];
    
    if (info.name) parts.push(`Name: ${info.name}`);
    if (info.title) parts.push(`Title: ${info.title}`);
    if (info.current_position) parts.push(`Current Position: ${info.current_position}`);
    if (info.location) parts.push(`Location: ${info.location}`);
    if (info.email) parts.push(`Email: ${info.email}`);
    if (info.portfolio) parts.push(`Portfolio: ${info.portfolio}`);
    if (info.github) parts.push(`GitHub: ${info.github}`);
    if (info.linkedin) parts.push(`LinkedIn: ${info.linkedin}`);
    
    documents.push({
      pageContent: parts.join('\n'),
      metadata: { 
        ...metadata, 
        section: 'personal_info', 
        type: 'contact'
      }
    });
  }
  
  // Process professional summary
  if (profile.professional_summary) {
    console.log('Processing professional summary...');
    const summary = profile.professional_summary;
    const parts = ['Professional Summary:'];
    
    if (summary.bio_default) parts.push(summary.bio_default);
    if (summary.career_progression) parts.push(`Career Progression: ${summary.career_progression}`);
    if (summary.years_experience) parts.push(`Years of Experience: ${summary.years_experience}`);
    if (summary.elevator_pitch) parts.push(`Elevator Pitch: ${summary.elevator_pitch}`);
    
    documents.push({
      pageContent: parts.join('\n'),
      metadata: { 
        ...metadata, 
        section: 'professional_summary', 
        type: 'summary'
      }
    });
  }
  
  // Process achievements
  if (profile.achievements && Array.isArray(profile.achievements)) {
    console.log('Processing achievements...');
    const content = `Achievements:\n${profile.achievements.map((achievement, i) => `${i + 1}. ${achievement}`).join('\n')}`;
    documents.push({
      pageContent: content,
      metadata: { 
        ...metadata, 
        section: 'achievements', 
        type: 'achievements'
      }
    });
  }
  
  // Process research interests
  if (profile.research_interests && Array.isArray(profile.research_interests)) {
    console.log('Processing research interests...');
    const content = `Research Interests: ${profile.research_interests.join(', ')}`;
    documents.push({
      pageContent: content,
      metadata: { 
        ...metadata, 
        section: 'research_interests', 
        type: 'interests'
      }
    });
  }
  
  // Process soft skills
  if (profile.soft_skills && Array.isArray(profile.soft_skills)) {
    console.log('Processing soft skills...');
    const content = `Soft Skills: ${profile.soft_skills.join(', ')}`;
    documents.push({
      pageContent: content,
      metadata: { 
        ...metadata, 
        section: 'soft_skills', 
        type: 'soft_skills'
      }
    });
  }
  
  // Process interests
  if (profile.interests && Array.isArray(profile.interests)) {
    console.log('Processing personal interests...');
    const content = `Personal Interests: ${profile.interests.join(', ')}`;
    documents.push({
      pageContent: content,
      metadata: { 
        ...metadata, 
        section: 'interests', 
        type: 'personal_interests'
      }
    });
  }
  
  console.log(`Generated ${documents.length} documents total`);
  return documents;
};

async function syncProfileData() {
  console.log('Starting profile data sync to Pinecone...');
  console.log('==========================================');
  
  try {
    // Check environment variables
    console.log('1. Checking environment variables...');
    if (!process.env.COHERE_API_KEY) {
      console.error('❌ Missing COHERE_API_KEY');
      console.log('Get one free at: https://dashboard.cohere.ai/api-keys');
      return;
    }
    console.log('✅ COHERE_API_KEY found');
    
    if (!process.env.PINECONE_API_KEY) {
      console.error('❌ Missing PINECONE_API_KEY');
      return;
    }
    console.log('✅ PINECONE_API_KEY found');
    
    // Load profile data
    console.log('\n2. Loading profile data...');
    const profilePath = path.join(__dirname, '..', 'data', 'profile.json');
    if (!fs.existsSync(profilePath)) {
      console.error('❌ Profile.json not found');
      return;
    }
    
    const profile = JSON.parse(fs.readFileSync(profilePath, 'utf-8'));
    console.log('✅ Profile loaded successfully');
    console.log(`   - Projects: ${profile.projects?.length || 0}`);
    console.log(`   - Research: ${profile.research?.length || 0}`);
    console.log(`   - Work Experience: ${profile.work_experience?.length || 0}`);
    
    // Dynamic imports for ES modules
    console.log('\n3. Loading dependencies...');
    const { Pinecone } = await import('@pinecone-database/pinecone');
    const { PineconeStore } = await import('@langchain/pinecone');
    const { RecursiveCharacterTextSplitter } = await import('langchain/text_splitter');
    const { Document } = await import('langchain/document');
    console.log('✅ Dependencies loaded');
    
    // Initialize Pinecone
    console.log('\n4. Connecting to Pinecone...');
    const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
    const indexName = process.env.PINECONE_INDEX_NAME || "ganesh";
    
    const indexList = await pinecone.listIndexes();
    const indexExists = indexList.indexes?.some(index => index.name === indexName);
    
    if (!indexExists) {
      console.error(`❌ Index "${indexName}" not found. Please create it first.`);
      return;
    }
    
    console.log(`✅ Connected to index: ${indexName}`);
    
    // Get index stats before sync
    const pineconeIndex = pinecone.Index(indexName);
    const statsBefore = await pineconeIndex.describeIndexStats();
    console.log(`   - Current vectors: ${statsBefore.totalVectorCount}`);
    console.log(`   - Dimension: ${statsBefore.dimension}`);
    
    // Initialize embeddings
    console.log('\n5. Initializing embeddings...');
    const embeddings = new CohereEmbeddings();
    console.log('✅ Embeddings initialized with Cohere embed-english-light-v3.0');
    
    // Initialize vector store
    console.log('\n6. Initializing vector store...');
    const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
      pineconeIndex,
      namespace: process.env.PINECONE_NAMESPACE || "default",
    });
    console.log('✅ Vector store initialized');
    
    // Process profile data into documents
    console.log('\n7. Processing profile data...');
    const documents = processProfileData(profile, { 
      userId: "default",
      source: "profile.json",
      syncDate: new Date().toISOString()
    });
    
    if (documents.length === 0) {
      console.log('❌ No documents generated');
      return;
    }
    
    console.log(`✅ Generated ${documents.length} documents`);
    
    // Show sample content
    console.log('\nSample document content:');
    console.log('─'.repeat(50));
    console.log(documents[0]?.pageContent.substring(0, 200) + '...');
    console.log('─'.repeat(50));
    
    // Convert to Document objects
    const docObjects = documents.map(doc => new Document(doc));
    
    // Split documents into chunks
    console.log('\n8. Splitting documents...');
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 800,
      chunkOverlap: 200,
    });
    
    const splitDocs = await textSplitter.splitDocuments(docObjects);
    console.log(`✅ Split into ${splitDocs.length} chunks`);
    
    // Clear existing data
    console.log('\n9. Clearing existing data...');
    try {
      await pineconeIndex.namespace(process.env.PINECONE_NAMESPACE || "default").deleteAll();
      console.log('✅ Existing data cleared');
      await new Promise(resolve => setTimeout(resolve, 5000));
    } catch (error) {
      console.log(' Could not clear existing data, continuing...');
    }
    
    // Upload documents in small batches
    console.log('\n10. Uploading to Pinecone...');
    const batchSize = 2;
    let successCount = 0;
    
    for (let i = 0; i < splitDocs.length; i += batchSize) {
      const batch = splitDocs.slice(i, i + batchSize);
      const batchNum = Math.floor(i / batchSize) + 1;
      const totalBatches = Math.ceil(splitDocs.length / batchSize);
      
      try {
        console.log(`Uploading batch ${batchNum}/${totalBatches} (${batch.length} documents)`);
        await vectorStore.addDocuments(batch);
        successCount += batch.length;
        console.log(`✅ Batch ${batchNum} uploaded successfully`);
        
        if (i + batchSize < splitDocs.length) {
          console.log('   Waiting 5 seconds before next batch...');
          await new Promise(resolve => setTimeout(resolve, 5000));
        }
      } catch (error) {
        console.error(`❌ Batch ${batchNum} failed:`, error.message);
      }
    }
    
    // Wait for indexing to complete
    console.log('\n11. Waiting for indexing to complete...');
    await new Promise(resolve => setTimeout(resolve, 10000));
    
    // Verify the upload
    console.log('\n12. Verifying upload...');
    const statsAfter = await pineconeIndex.describeIndexStats();
    console.log('✅ Upload verification:');
    console.log(`   - Vectors before: ${statsBefore.totalVectorCount}`);
    console.log(`   - Vectors after: ${statsAfter.totalVectorCount}`);
    console.log(`   - Successfully uploaded: ${successCount}/${splitDocs.length}`);
    console.log(`   - Dimension: ${statsAfter.dimension}`);
    console.log(`   - Namespaces: ${Object.keys(statsAfter.namespaces || {}).join(', ')}`);
    
    // Test search functionality
    console.log('\n13. Testing search...');
    try {
      const testResults = await vectorStore.similaritySearch("machine learning projects", 3);
      console.log(`✅ Search test successful: Found ${testResults.length} relevant documents`);
      if (testResults.length > 0) {
        console.log('Sample search result:');
        console.log('─'.repeat(30));
        console.log(testResults[0].pageContent.substring(0, 150) + '...');
        console.log('─'.repeat(30));
      }
    } catch (error) {
      console.error('❌ Search test failed:', error.message);
    }
    
    console.log('\n==========================================');
    console.log('🎉 SYNC COMPLETED SUCCESSFULLY!');
    console.log('Your RAG system is now ready to use.');
    console.log('==========================================');
    
  } catch (error) {
    console.error('❌ Sync failed:', error);
    console.error('Full error details:', error.stack);
  }
}

// Run sync
syncProfileData();