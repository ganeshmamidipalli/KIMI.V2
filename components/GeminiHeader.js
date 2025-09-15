'use client';
import { Plus, User, Menu, Settings } from 'lucide-react';
import styles from './GeminiHeader.module.css';

export default function GeminiHeader({ onNewChat, onMenuClick, onSettingsClick }) {
  return (
    <header className={styles.header}>
      <div className={styles.leftSection}>
        <button 
          className={styles.menuButton}
          onClick={onMenuClick}
          aria-label="Menu"
        >
          <Menu size={20} />
        </button>
        
        <button 
          className={styles.newChatButton}
          onClick={onNewChat}
        >
          <Plus size={16} />
          New Chat
        </button>
      </div>
      
      <div className={styles.centerSection}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M12 6v6l4 2"></path>
            </svg>
          </div>
          <span className={styles.logoText}>KIMI</span>
        </div>
      </div>
      
      <div className={styles.rightSection}>
        <button 
          className={styles.settingsButton}
          onClick={onSettingsClick}
          aria-label="Settings"
        >
          <Settings size={18} />
        </button>
        
        <button 
          className={styles.userButton}
          aria-label="Account"
        >
          <User size={18} />
        </button>
      </div>
    </header>
  );
}
