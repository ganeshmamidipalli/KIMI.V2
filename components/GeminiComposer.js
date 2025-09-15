'use client';
import { useState, useRef, useCallback, useEffect } from 'react';
import { Paperclip, Mic, Send, Upload } from 'lucide-react';
import Uploader from './Uploader.js';
import styles from './GeminiComposer.module.css';

export default function GeminiComposer({ 
  onSend, 
  onUpload, 
  disabled = false, 
  placeholder = "Ask KIMI anything…" 
}) {
  const [value, setValue] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [showUploader, setShowUploader] = useState(false);
  const textareaRef = useRef(null);

  const canSend = value.trim().length > 0 && !disabled;

  const handleSend = useCallback(() => {
    if (!canSend) return;
    
    onSend?.(value.trim(), attachments);
    setValue('');
    setAttachments([]);
    setShowUploader(false);
    
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [value, attachments, canSend, onSend]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  const handleTextareaChange = useCallback((e) => {
    setValue(e.target.value);
    
    // Auto-resize textarea
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 160) + 'px';
  }, []);

  const handleFiles = useCallback((files) => {
    setAttachments(files);
    onUpload?.(files);
  }, [onUpload]);

  const handleUploadClick = useCallback(() => {
    setShowUploader(!showUploader);
  }, [showUploader]);

  // Focus textarea on mount
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, []);

  return (
    <div className={styles.composer}>
      <div className={styles.composerContainer}>
        {/* Uploader */}
        {showUploader && (
          <div className={styles.uploaderSection}>
            <Uploader 
              onFiles={handleFiles}
              maxFiles={5}
              maxSizeMB={10}
            />
          </div>
        )}

        {/* Attachment chips */}
        {attachments.length > 0 && (
          <div className={styles.attachments}>
            {attachments.map((file, index) => (
              <div key={index} className={styles.attachmentChip}>
                <Upload size={14} />
                <span className={styles.attachmentName}>{file.name}</span>
              </div>
            ))}
          </div>
        )}

        {/* Input area */}
        <div className={styles.inputArea}>
          <button 
            className={styles.attachButton}
            onClick={handleUploadClick}
            aria-label="Attach files"
            disabled={disabled}
          >
            <Paperclip size={18} />
          </button>
          
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={styles.textarea}
            disabled={disabled}
            rows={1}
          />
          
          <button 
            className={styles.voiceButton}
            aria-label="Voice input"
            disabled={disabled}
          >
            <Mic size={18} />
          </button>
          
          <button 
            className={`${styles.sendButton} ${canSend ? styles.sendButtonActive : ''}`}
            onClick={handleSend}
            disabled={!canSend}
            aria-label="Send message"
          >
            <Send size={18} />
          </button>
        </div>
        
        <div className={styles.composerFooter}>
          <span className={styles.helpText}>
            Enter to send • Shift+Enter for newline
          </span>
        </div>
      </div>
    </div>
  );
}
