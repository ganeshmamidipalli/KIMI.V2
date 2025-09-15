import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import GeminiHeader from '../components/GeminiHeader';
import SidebarStepper from '../components/SidebarStepper';
import GeminiComposer from '../components/GeminiComposer';
import DynamicForm from '../components/DynamicForm';
import styles from '../styles/GeminiChat.module.css';

export default function ChatPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('chats');
  const [showProcurementForm, setShowProcurementForm] = useState(false);
  const [currentStep, setCurrentStep] = useState('need');
  const [threadId, setThreadId] = useState(null);
  const [canGenerate, setCanGenerate] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedDocs, setGeneratedDocs] = useState(null);
  const messagesEndRef = useRef(null);
  const router = useRouter();

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('kimi_token');
    const userData = localStorage.getItem('kimi_user');
    
    if (!token || !userData) {
      router.push('/login');
      return;
    }

    try {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      setLoading(false);
    } catch (error) {
      console.error('Error parsing user data:', error);
      router.push('/login');
    }
  }, [router]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (message, attachments = []) => {
    const userMessage = { role: 'user', content: message, attachments };
    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);

    // Check for procurement intent
    if (hasProcurementIntent(message) && !showProcurementForm) {
      setShowProcurementForm(true);
      setCurrentStep('need');
      setThreadId(`thread_${Date.now()}`);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'I detected procurement intent in your message. Let me help you through our 5-step procurement workflow. We\'ll start by defining your needs.' 
      }]);
      setIsTyping(false);
      return;
    }

    try {
      const token = localStorage.getItem('kimi_token');
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          message,
          sessionId: `session_${Date.now()}`
        }),
      });

      const data = await response.json();
      
      if (response.ok) {
        await typewriterEffect(data.reply || data.response);
      } else {
        setMessages(prev => [...prev, { 
          role: 'assistant', 
          content: 'Sorry, I encountered an error. Please try again.' 
        }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Sorry, I encountered an error. Please try again.' 
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const typewriterEffect = (text) => {
    return new Promise((resolve) => {
      const assistantMessage = { role: 'assistant', content: '' };
      setMessages(prev => [...prev, assistantMessage]);

      let index = 0;
      const timer = setInterval(() => {
        if (index < text.length) {
          setMessages(prev => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1].content = text.substring(0, index + 1);
            return newMessages;
          });
          index++;
        } else {
          clearInterval(timer);
          resolve();
        }
      }, 20);
    });
  };

  const handleNewChat = () => {
    setMessages([]);
    setActiveSection('chats');
    setShowProcurementForm(false);
    setCurrentStep('need');
    setThreadId(null);
    setCanGenerate(false);
    setGeneratedDocs(null);
  };

  // Check if message contains procurement intent
  const hasProcurementIntent = (message) => {
    const procurementKeywords = [
      'buy', 'purchase', 'procure', 'vendor', 'supplier', 'quote', 'rfq', 
      'price', 'spec', 'po', 'purchase order', 'subcontract', 'sourcing',
      'agreement', 'contract', 'pmo', 'approval', 'budget', 'cost'
    ];
    
    const lowerMessage = message.toLowerCase();
    return procurementKeywords.some(keyword => lowerMessage.includes(keyword));
  };

  // Handle form submission
  const handleFormSubmit = async (result) => {
    if (result.ok) {
      setCurrentStep(result.nextStep || 'complete');
      
      if (result.canGenerate) {
        setCanGenerate(true);
      }
      
      // Add a system message about the form completion
      const stepMessages = {
        need: 'Need defined successfully. Moving to vendor sourcing.',
        options: 'Vendors identified. Moving to pricing and quotes.',
        pricing: 'Pricing method selected. Moving to evaluation.',
        evaluate: 'Evaluation complete. Moving to approvals.',
        approve: 'All steps completed. Ready to generate agreement.'
      };
      
      if (stepMessages[result.nextStep]) {
        addMessage('assistant', stepMessages[result.nextStep]);
      }
      
      if (result.nextStep === null) {
        setShowProcurementForm(false);
        addMessage('assistant', 'Procurement workflow completed! You can now generate your PMO agreement.');
      }
    }
  };

  // Handle document generation
  const handleGenerateAgreement = async () => {
    if (!threadId) return;
    
    setIsGenerating(true);
    
    try {
      // Get thread state first
      const eligibilityResponse = await fetch(`/api/agreements/eligibility?threadId=${threadId}`);
      const eligibilityData = await eligibilityResponse.json();
      
      if (!eligibilityData.canGenerate) {
        addMessage('assistant', `Cannot generate agreement yet. Missing: ${eligibilityData.missing.join(', ')}`);
        return;
      }
      
      // Generate the document
      const generateResponse = await fetch('/api/agreements/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('kimi_token')}`
        },
        body: JSON.stringify({
          threadId,
          payload: eligibilityData.state
        })
      });
      
      const generateData = await generateResponse.json();
      
      if (generateResponse.ok) {
        setGeneratedDocs(generateData);
        addMessage('assistant', `✅ PMO Agreement generated successfully! You can download the documents below.`);
      } else {
        addMessage('assistant', `❌ Error generating agreement: ${generateData.error}`);
      }
    } catch (error) {
      console.error('Error generating agreement:', error);
      addMessage('assistant', '❌ Error generating agreement. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleMenuClick = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleSettingsClick = () => {
    router.push('/settings');
  };

  const handleSectionChange = (section) => {
    setActiveSection(section);
  };

  const handleBackToChats = () => {
    setActiveSection('chats');
  };


  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Loading KIMI...</p>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Chat - KIMI</title>
        <meta name="description" content="KIMI - Knowmadics Sourcing Intelligence" />
      </Head>
      
      <div className={styles.chatPage}>
        <GeminiHeader 
          onNewChat={handleNewChat}
          onMenuClick={handleMenuClick}
          onSettingsClick={handleSettingsClick}
        />
        
        <div className={styles.chatLayout}>
          <div className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ''}`}>
            <SidebarStepper 
              messages={messages} 
              activeSection={activeSection}
              onSectionChange={handleSectionChange}
              onBackToChats={handleBackToChats}
              user={user}
            />
          </div>
          
          <main className={styles.mainContent}>
            <div className={styles.messagesContainer}>
              {messages.length === 0 && (
                <div className={styles.welcomeMessage}>
                  <div className={styles.welcomeCard}>
                    <h3>👋 Welcome to KIMI!</h3>
                    <p>I'm your AI assistant for sourcing, pricing, and procurement.</p>
                    <p>Ask anything. Say 'start procurement' to begin sourcing.</p>
                    <div className={styles.suggestionChips}>
                      <button 
                        className={styles.chip}
                        onClick={() => handleSendMessage("I need to buy laptops for my team")}
                      >
                        🛒 Procurement & Sourcing
                      </button>
                      <button 
                        className={styles.chip}
                        onClick={() => handleSendMessage("Show me quotes for Cisco firewalls")}
                      >
                        💰 Price Comparison & Quotes
                      </button>
                      <button 
                        className={styles.chip}
                        onClick={() => handleSendMessage("Help me draft an RFQ for software")}
                      >
                        📋 RFQ & Contract Drafting
                      </button>
                    </div>
                  </div>
                </div>
              )}
              
              {messages.map((message, index) => (
                <div key={index} className={`${styles.message} ${styles[message.role]}`}>
                  <div className={styles.messageContent}>
                    {message.role === 'assistant' && message.content.includes('compare') && (
                      <PriceBarChart data={[
                        { vendor: "Vendor A", price: 2500 },
                        { vendor: "Vendor B", price: 3200 },
                        { vendor: "Vendor C", price: 2800 }
                      ]} />
                    )}
                    <div className={styles.messageText}>{message.content}</div>
                  </div>
                </div>
              ))}

              {/* Dynamic Form for Procurement Workflow */}
              {showProcurementForm && (
                <div className={styles.formContainer}>
                  <DynamicForm
                    step={currentStep}
                    threadId={threadId}
                    onFormSubmit={handleFormSubmit}
                    onGenerateAgreement={handleGenerateAgreement}
                    canGenerate={canGenerate}
                    isGenerating={isGenerating}
                  />
                </div>
              )}

              {/* Generated Documents */}
              {generatedDocs && (
                <div className={styles.documentsContainer}>
                  <h3>📄 Generated Documents</h3>
                  <div className={styles.documentLinks}>
                    <a 
                      href={generatedDocs.docxUrl} 
                      download 
                      className={styles.documentLink}
                    >
                      📝 Download DOCX
                    </a>
                    <a 
                      href={generatedDocs.pdfUrl} 
                      download 
                      className={styles.documentLink}
                    >
                      📄 Download PDF
                    </a>
                  </div>
                  <div className={styles.checklist}>
                    <h4>✅ Checklist Complete:</h4>
                    <ul>
                      {generatedDocs.checklist.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              
              {isTyping && (
                <div className={`${styles.message} ${styles.assistant}`}>
                  <div className={styles.messageContent}>
                    <div className={styles.typingIndicator}>
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>
          </main>
        </div>
        
        <GeminiComposer 
          onSend={handleSendMessage}
          disabled={isTyping}
        />

      </div>
    </>
  );
}