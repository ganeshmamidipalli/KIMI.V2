'use client';
import { useRef, useState, useCallback } from 'react';
import { Paperclip, X, FileText, Image, File } from 'lucide-react';
import styles from './Uploader.module.css';

export default function Uploader({ onFiles, maxFiles = 5, maxSizeMB = 10 }) {
  const [hover, setHover] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const inputRef = useRef(null);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setHover(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setHover(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setHover(false);
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  }, []);

  const handleFiles = useCallback((files) => {
    const validFiles = files.filter(file => {
      if (file.size > maxSizeMB * 1024 * 1024) {
        alert(`File ${file.name} is too large. Maximum size is ${maxSizeMB}MB.`);
        return false;
      }
      return true;
    });

    const newFiles = [...selectedFiles, ...validFiles].slice(0, maxFiles);
    setSelectedFiles(newFiles);
    onFiles?.(newFiles);
  }, [selectedFiles, maxFiles, maxSizeMB, onFiles]);

  const removeFile = useCallback((index) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    onFiles?.(newFiles);
  }, [selectedFiles, onFiles]);

  const getFileIcon = (file) => {
    const type = file.type;
    if (type.startsWith('image/')) return <Image size={16} />;
    if (type.startsWith('text/') || type.includes('pdf')) return <FileText size={16} />;
    return <File size={16} />;
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={styles.uploader}>
      {/* File chips */}
      {selectedFiles.length > 0 && (
        <div className={styles.fileChips}>
          {selectedFiles.map((file, index) => (
            <div key={index} className={styles.fileChip}>
              <div className={styles.fileInfo}>
                {getFileIcon(file)}
                <span className={styles.fileName}>{file.name}</span>
                <span className={styles.fileSize}>{formatFileSize(file.size)}</span>
              </div>
              <button
                onClick={() => removeFile(index)}
                className={styles.removeButton}
                aria-label="Remove file"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Upload area */}
      <div
        className={`${styles.uploadArea} ${hover ? styles.hover : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <Paperclip size={20} className={styles.uploadIcon} />
        <span className={styles.uploadText}>
          {selectedFiles.length === 0 
            ? 'Drop files here or click to upload' 
            : `Add more files (${selectedFiles.length}/${maxFiles})`
          }
        </span>
        <input
          ref={inputRef}
          type="file"
          multiple
          className={styles.hiddenInput}
          onChange={(e) => handleFiles(Array.from(e.target.files || []))}
          accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.gif,.xlsx,.xls,.csv"
        />
      </div>

      {/* Upload info */}
      <div className={styles.uploadInfo}>
        <span>Supported: PDF, DOC, TXT, Images, Excel</span>
        <span>Max size: {maxSizeMB}MB per file</span>
      </div>
    </div>
  );
}
