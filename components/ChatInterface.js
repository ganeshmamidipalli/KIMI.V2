// components/ChatInterface.js
import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import styles from './ChatInterface.module.css';
import ProcurementForm from './ProcurementForm';

const ChatInterface = ({ sessionId, onMessageSent, initialMessages = [] }) => {
  const [messages, setMessages] = useState(initialMessages);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(null);
  const [missingFields, setMissingFields] = useState([]);
  const [category, setCategory] = useState('other');

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    // Auto-focus on input when component mounts
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);


  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessage = { role: 'user', content: inputValue };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const token = localStorage.getItem('kimi_token');
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          message: inputValue,
          sessionId: sessionId || 'default'
        }),
      });

      const data = await response.json();
      
      if (response.ok) {
        // Always show the assistant's message first
        setIsTyping(true);
        await typewriterEffect(data.reply || data.response);
        
        // Then check if validation is required and show form
        if (data.validation_required) {
          setMissingFields(data.missing_fields || []);
          setCategory(data.category || 'other');
          setShowForm(true);
          setFormData(data.formData || {});
        } else {
          setShowForm(false);
          setMissingFields([]);
          setCategory('other');
          setFormData({});
        }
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
      setIsLoading(false);
      setIsTyping(false);
      // Notify parent component that a message was sent
      if (onMessageSent) {
        onMessageSent();
      }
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

  const handleFormSubmit = async (formData) => {
    try {
      // Create a message with the form data
      const formMessage = `Here are my procurement details:
Project Name: ${formData.project_name}
Project Lead: ${formData.project_lead}
Budget: ${formData.budget}
Product Urgency: ${formData.product_urgency}
Delivery Date: ${formData.time_of_delivery}`;

      const userMessage = { role: 'user', content: formMessage };
      setMessages(prev => [...prev, userMessage]);
      setShowForm(false);
      setIsLoading(true);

      // Submit the form data to the API
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          message: formMessage,
          formData: formData 
        }),
      });

      const data = await response.json();
      
      if (response.ok) {
        setIsTyping(true);
        await typewriterEffect(data.reply || data.response);
        
        // Form submission handled by main flow above
      } else {
        setMessages(prev => [...prev, { 
          role: 'assistant', 
          content: 'Sorry, I encountered an error processing your form. Please try again.' 
        }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Sorry, I encountered an error processing your form. Please try again.' 
      }]);
    } finally {
      setIsLoading(false);
      setIsTyping(false);
    }
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setMissingFields([]);
    setFormData(null);
  };

  return (
    <div className={styles.chatContainer}>
      <div className={styles.chatHeader}>
        <h1>Chat with AI Assistant</h1>
        <p>Ask me anything about projects, experience, or get relevant resources!</p>
      </div>

      <div className={styles.messagesContainer}>
        {messages.length === 0 && (
          <div className={styles.welcomeMessage}>
            <div className={styles.welcomeCard}>
              <h3>👋 Welcome! I'm here to help</h3>
              <p>You can ask me about:</p>
              <ul>
                <li>Background and experience</li>
                <li>Projects and work</li>
                <li>Skills and expertise</li>
                <li>Resume downloads for specific roles</li>
              </ul>
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <div key={index} className={`${styles.message} ${styles[message.role]}`}>
            <div className={styles.messageContent}>
              <ReactMarkdown 
                components={{
                  h1: ({children}) => <h1 className={styles.markdownH1}>{children}</h1>,
                  h2: ({children}) => <h2 className={styles.markdownH2}>{children}</h2>,
                  h3: ({children}) => <h3 className={styles.markdownH3}>{children}</h3>,
                  p: ({children}) => <p className={styles.markdownP}>{children}</p>,
                  ul: ({children}) => <ul className={styles.markdownUl}>{children}</ul>,
                  ol: ({children}) => <ol className={styles.markdownOl}>{children}</ol>,
                  li: ({children}) => <li className={styles.markdownLi}>{children}</li>,
                  strong: ({children}) => <strong className={styles.markdownStrong}>{children}</strong>,
                  em: ({children}) => <em className={styles.markdownEm}>{children}</em>,
                  code: ({children}) => <code className={styles.markdownCode}>{children}</code>,
                  pre: ({children}) => <pre className={styles.markdownPre}>{children}</pre>,
                  table: ({children}) => <table className={styles.markdownTable}>{children}</table>,
                  thead: ({children}) => <thead className={styles.markdownThead}>{children}</thead>,
                  tbody: ({children}) => <tbody className={styles.markdownTbody}>{children}</tbody>,
                  tr: ({children}) => <tr className={styles.markdownTr}>{children}</tr>,
                  th: ({children}) => <th className={styles.markdownTh}>{children}</th>,
                  td: ({children}) => <td className={styles.markdownTd}>{children}</td>,
                  blockquote: ({children}) => <blockquote className={styles.markdownBlockquote}>{children}</blockquote>,
                  hr: ({children}) => <hr className={styles.markdownHr}>{children}</hr>
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          </div>
        ))}

        {showForm && (
          <div className={`${styles.message} ${styles.assistant}`}>
            <div className={styles.messageContent}>
              <ProcurementForm
                missingFields={missingFields}
                category={category}
                initialData={formData || {}}
                onSubmit={handleFormSubmit}
                onCancel={handleFormCancel}
              />
            </div>
          </div>
        )}

        {isLoading && (
          <div className={`${styles.message} ${styles.assistant}`}>
            <div className={styles.messageContent}>
              <div className={styles.loadingDots}>
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className={styles.inputForm}>
        <div className={styles.inputContainer}>
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask me anything..."
            className={styles.messageInput}
            disabled={isLoading}
          />
          <button 
            type="submit" 
            className={styles.sendButton}
            disabled={isLoading || !inputValue.trim()}
          >
            {isLoading ? '...' : '→'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatInterface;