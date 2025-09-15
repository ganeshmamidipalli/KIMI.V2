// components/DocumentPreview.js - Document preview and download component
import { useState } from 'react';
import { Download, FileText, CheckCircle, AlertCircle, Send, Eye } from 'lucide-react';
import styles from './DocumentPreview.module.css';

const DocumentPreview = ({ document, onDownload, onSend, onClose }) => {
  const [activeSection, setActiveSection] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async (format) => {
    setIsGenerating(true);
    try {
      await onDownload(document, format);
    } catch (error) {
      console.error('Download failed:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSend = async () => {
    setIsGenerating(true);
    try {
      await onSend(document);
    } catch (error) {
      console.error('Send failed:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const getComplianceStatus = () => {
    if (document?.summary?.complianceStatus === 'Compliant') {
      return { status: 'compliant', icon: CheckCircle, text: 'Policy Compliant' };
    }
    return { status: 'non-compliant', icon: AlertCircle, text: 'Policy Issues' };
  };

  const compliance = getComplianceStatus();
  const ComplianceIcon = compliance.icon;

  return (
    <div className={styles.previewContainer}>
      <div className={styles.previewHeader}>
        <div className={styles.headerLeft}>
          <FileText size={20} />
          <div>
            <h3>New Supplier Agreement - PMO</h3>
            <p>Generated on {document?.metadata?.generatedAt ? new Date(document.metadata.generatedAt).toLocaleDateString() : 'Unknown'}</p>
          </div>
        </div>
        
        <div className={styles.headerRight}>
          <div className={`${styles.complianceStatus} ${styles[compliance.status]}`}>
            <ComplianceIcon size={16} />
            <span>{compliance.text}</span>
          </div>
          
          <button 
            className={styles.closeButton}
            onClick={onClose}
            title="Close preview"
          >
            ×
          </button>
        </div>
      </div>

      <div className={styles.previewBody}>
        <div className={styles.sidebar}>
          <h4>Document Sections</h4>
          <nav className={styles.sectionNav}>
            {document?.sections?.map((section, index) => (
              <button
                key={index}
                className={`${styles.sectionButton} ${activeSection === index ? styles.active : ''}`}
                onClick={() => setActiveSection(index)}
              >
                {section.title}
              </button>
            ))}
          </nav>
        </div>

        <div className={styles.content}>
          <div className={styles.sectionHeader}>
            <h2>{document?.sections?.[activeSection]?.title}</h2>
          </div>
          
          <div className={styles.sectionContent}>
            <pre className={styles.contentText}>
              {document?.sections?.[activeSection]?.content || 'No content available'}
            </pre>
          </div>
        </div>
      </div>

      <div className={styles.previewFooter}>
        <div className={styles.summary}>
          <div className={styles.summaryItem}>
            <span className={styles.label}>Total Cost:</span>
            <span className={styles.value}>${document?.summary?.totalCost?.toLocaleString() || '0'}</span>
          </div>
          <div className={styles.summaryItem}>
            <span className={styles.label}>Vendors:</span>
            <span className={styles.value}>{document?.summary?.vendorCount || 0}</span>
          </div>
          <div className={styles.summaryItem}>
            <span className={styles.label}>Duration:</span>
            <span className={styles.value}>{document?.summary?.duration || 'N/A'}</span>
          </div>
        </div>

        <div className={styles.actions}>
          <button
            className={styles.downloadButton}
            onClick={() => handleDownload('pdf')}
            disabled={isGenerating}
          >
            <Download size={16} />
            {isGenerating ? 'Generating...' : 'Download PDF'}
          </button>
          
          <button
            className={styles.downloadButton}
            onClick={() => handleDownload('docx')}
            disabled={isGenerating}
          >
            <Download size={16} />
            {isGenerating ? 'Generating...' : 'Download DOCX'}
          </button>
          
          <button
            className={styles.sendButton}
            onClick={handleSend}
            disabled={isGenerating || !document?.summary?.readyForApproval}
          >
            <Send size={16} />
            {isGenerating ? 'Sending...' : 'Send to PMO/Contracts'}
          </button>
        </div>
      </div>

      {!document?.summary?.readyForApproval && (
        <div className={styles.warningBanner}>
          <AlertCircle size={16} />
          <span>Document is not ready for approval. Please complete all required fields and ensure policy compliance.</span>
        </div>
      )}
    </div>
  );
};

export default DocumentPreview;
