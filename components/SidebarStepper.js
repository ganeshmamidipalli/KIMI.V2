'use client';
import { MessageSquare } from 'lucide-react';
import styles from './SidebarStepper.module.css';

export default function SidebarStepper({ 
  messages = [], 
  activeSection = 'chats', 
  onSectionChange,
  onBackToChats,
  user = null 
}) {
  
  const getTimeBasedGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const getUserName = () => {
    if (user?.personal_info?.firstname) {
      return user.personal_info.firstname;
    }
    if (user?.personal_info?.name) {
      return user.personal_info.name.split(' ')[0];
    }
    return 'there';
  };

  return (
    <aside className={styles.sidebar}>
      <div className={styles.header}>
        <h2>KIMI Assistant</h2>
        <p>{getTimeBasedGreeting()}, {getUserName()}.</p>
      </div>
      
      <div className={styles.sectionSwitcher}>
        <button 
          className={`${styles.sectionButton} ${activeSection === 'chats' ? styles.active : ''}`}
          onClick={() => onSectionChange('chats')}
        >
          <MessageSquare size={16} />
          Chats
        </button>
      </div>

      <div className={styles.chatsList}>
        <div className={styles.chatItem}>
          <div className={styles.chatTitle}>Current Session</div>
          <div className={styles.chatPreview}>
            {messages.length > 0 ? messages[messages.length - 1].content.substring(0, 50) + '...' : 'Start a new conversation'}
          </div>
          <div className={styles.chatTime}>
            {messages.length > 0 ? 'Just now' : 'Ready to chat'}
          </div>
        </div>
      </div>

      <div className={styles.welcome}>
        <div className={styles.welcomeCard}>
          <h3>👋 Welcome!</h3>
          <p>I can help you with:</p>
          <ul>
            <li>Finding vendors and suppliers</li>
            <li>Comparing quotes and pricing</li>
            <li>Drafting RFQs and contracts</li>
            <li>Procurement workflows</li>
          </ul>
          <p className={styles.subtext}>Ask anything or say 'start procurement' to begin sourcing.</p>
        </div>
      </div>
    </aside>
  );
}
