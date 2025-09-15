'use client';
import { useState, useEffect } from 'react';
import { Check, AlertCircle, Upload, X } from 'lucide-react';
import styles from './DynamicForm.module.css';

const DynamicForm = ({ 
  step, 
  threadId, 
  onFormSubmit, 
  onGenerateAgreement,
  canGenerate = false,
  isGenerating = false 
}) => {
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);

  // Form configurations for each step
  const formConfigs = {
    need: {
      title: 'Define Need',
      description: 'Tell us about your procurement requirements',
      fields: [
        {
          id: 'need_summary',
          type: 'textarea',
          label: 'What do you need?',
          placeholder: 'Describe what you need to procure...',
          required: true,
          rows: 4
        },
        {
          id: 'category',
          type: 'select',
          label: 'Category',
          required: true,
          options: [
            { value: 'hardware', label: 'Hardware' },
            { value: 'software', label: 'Software' },
            { value: 'services', label: 'Services' },
            { value: 'other', label: 'Other' }
          ]
        },
        {
          id: 'quantity',
          type: 'number',
          label: 'Quantity',
          required: true,
          min: 1,
          placeholder: 'How many units?'
        },
        {
          id: 'budget_total',
          type: 'currency',
          label: 'Budget Total',
          required: true,
          placeholder: 'Enter your budget amount'
        },
        {
          id: 'pop_start',
          type: 'date',
          label: 'Period Start',
          required: true
        },
        {
          id: 'pop_end',
          type: 'date',
          label: 'Period End',
          required: true
        },
        {
          id: 'description',
          type: 'textarea',
          label: 'Additional Details',
          placeholder: 'Any additional requirements or specifications...',
          required: false,
          rows: 3
        }
      ]
    },
    options: {
      title: 'Source Options',
      description: 'Identify potential suppliers and vendors',
      fields: [
        {
          id: 'vendors',
          type: 'vendor_list',
          label: 'Vendors',
          required: true,
          placeholder: 'Add at least 3 vendors'
        },
        {
          id: 'sole_source_justification',
          type: 'textarea',
          label: 'Sole Source Justification',
          placeholder: 'If sole source, explain why...',
          required: false,
          rows: 3
        }
      ]
    },
    pricing: {
      title: 'Price & Quotes',
      description: 'Determine pricing method and collect quotes',
      fields: [
        {
          id: 'pricing_method',
          type: 'select',
          label: 'Pricing Method',
          required: true,
          options: [
            { value: 'catalog', label: 'Catalog Pricing' },
            { value: 'rfq', label: 'Request for Quote (RFQ)' },
            { value: 'negotiated', label: 'Negotiated Pricing' }
          ]
        },
        {
          id: 'quotes',
          type: 'file',
          label: 'Quote Documents',
          required: false,
          accept: '.pdf,.doc,.docx,.xlsx',
          multiple: true
        },
        {
          id: 'rfq_details',
          type: 'textarea',
          label: 'RFQ Details',
          placeholder: 'Describe RFQ requirements...',
          required: false,
          rows: 3
        }
      ]
    },
    evaluate: {
      title: 'Evaluate & Recommend',
      description: 'Compare options and make your recommendation',
      fields: [
        {
          id: 'recommended_vendor',
          type: 'select',
          label: 'Recommended Vendor',
          required: true,
          options: [] // Will be populated from vendors
        },
        {
          id: 'expected_total_cost',
          type: 'currency',
          label: 'Expected Total Cost',
          required: true,
          placeholder: 'Final expected cost'
        },
        {
          id: 'selection_rationale',
          type: 'textarea',
          label: 'Selection Rationale',
          placeholder: 'Explain why you selected this vendor...',
          required: true,
          rows: 4
        }
      ]
    },
    approve: {
      title: 'Approvals & Handoff',
      description: 'Complete required approvals and finalize',
      fields: [
        {
          id: 'approvals',
          type: 'approval_list',
          label: 'Required Approvals',
          required: true
        },
        {
          id: 'approval_notes',
          type: 'textarea',
          label: 'Approval Notes',
          placeholder: 'Any additional notes for approvers...',
          required: false,
          rows: 3
        }
      ]
    }
  };

  const config = formConfigs[step];
  if (!config) {
    return <div>Invalid step: {step}</div>;
  }

  const handleInputChange = (fieldId, value) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }));
    if (errors[fieldId]) {
      setErrors(prev => ({ ...prev, [fieldId]: '' }));
    }
  };

  const handleFileUpload = (files) => {
    const newFiles = Array.from(files).map(file => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      file: file
    }));
    
    setUploadedFiles(prev => [...prev, ...newFiles]);
    handleInputChange('quotes', [...uploadedFiles, ...newFiles]);
  };

  const removeFile = (fileId) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
    const remainingFiles = uploadedFiles.filter(f => f.id !== fileId);
    handleInputChange('quotes', remainingFiles);
  };

  const validateForm = () => {
    const newErrors = {};
    
    config.fields.forEach(field => {
      if (field.required) {
        const value = formData[field.id];
        if (!value || (typeof value === 'string' && value.trim() === '') || 
            (Array.isArray(value) && value.length === 0)) {
          newErrors[field.id] = `${field.label} is required`;
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    
    try {
      const response = await fetch('/api/forms/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          threadId,
          step,
          data: formData
        }),
      });

      const result = await response.json();
      
      if (result.ok) {
        onFormSubmit(result);
      } else {
        setErrors(result.missing.reduce((acc, field) => {
          acc[field] = `${field} is required`;
          return acc;
        }, {}));
      }
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderField = (field) => {
    const value = formData[field.id] || '';
    const error = errors[field.id];

    switch (field.type) {
      case 'textarea':
        return (
          <div key={field.id} className={styles.fieldGroup}>
            <label className={styles.label}>
              {field.label} {field.required && <span className={styles.required}>*</span>}
            </label>
            <textarea
              className={`${styles.textarea} ${error ? styles.error : ''}`}
              value={value}
              onChange={(e) => handleInputChange(field.id, e.target.value)}
              placeholder={field.placeholder}
              rows={field.rows || 4}
            />
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );

      case 'select':
        return (
          <div key={field.id} className={styles.fieldGroup}>
            <label className={styles.label}>
              {field.label} {field.required && <span className={styles.required}>*</span>}
            </label>
            <select
              className={`${styles.select} ${error ? styles.error : ''}`}
              value={value}
              onChange={(e) => handleInputChange(field.id, e.target.value)}
            >
              <option value="">Select {field.label}</option>
              {field.options?.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );

      case 'number':
        return (
          <div key={field.id} className={styles.fieldGroup}>
            <label className={styles.label}>
              {field.label} {field.required && <span className={styles.required}>*</span>}
            </label>
            <input
              type="number"
              className={`${styles.input} ${error ? styles.error : ''}`}
              value={value}
              min={field.min}
              onChange={(e) => handleInputChange(field.id, e.target.value)}
              placeholder={field.placeholder}
            />
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );

      case 'currency':
        return (
          <div key={field.id} className={styles.fieldGroup}>
            <label className={styles.label}>
              {field.label} {field.required && <span className={styles.required}>*</span>}
            </label>
            <div className={styles.currencyInput}>
              <span className={styles.currencySymbol}>$</span>
              <input
                type="number"
                className={`${styles.input} ${error ? styles.error : ''}`}
                value={value}
                step="0.01"
                onChange={(e) => handleInputChange(field.id, e.target.value)}
                placeholder={field.placeholder}
              />
            </div>
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );

      case 'date':
        return (
          <div key={field.id} className={styles.fieldGroup}>
            <label className={styles.label}>
              {field.label} {field.required && <span className={styles.required}>*</span>}
            </label>
            <input
              type="date"
              className={`${styles.input} ${error ? styles.error : ''}`}
              value={value}
              onChange={(e) => handleInputChange(field.id, e.target.value)}
            />
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );

      case 'file':
        return (
          <div key={field.id} className={styles.fieldGroup}>
            <label className={styles.label}>
              {field.label} {field.required && <span className={styles.required}>*</span>}
            </label>
            <div className={styles.fileUpload}>
              <input
                type="file"
                id={`file-${field.id}`}
                multiple={field.multiple}
                accept={field.accept}
                onChange={(e) => handleFileUpload(e.target.files)}
                className={styles.fileInput}
              />
              <label htmlFor={`file-${field.id}`} className={styles.fileLabel}>
                <Upload size={16} />
                {field.placeholder || 'Upload files'}
              </label>
              {uploadedFiles.length > 0 && (
                <div className={styles.fileList}>
                  {uploadedFiles.map(file => (
                    <div key={file.id} className={styles.fileItem}>
                      <span className={styles.fileName}>{file.name}</span>
                      <button
                        type="button"
                        onClick={() => removeFile(file.id)}
                        className={styles.removeFile}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );

      case 'vendor_list':
        return (
          <div key={field.id} className={styles.fieldGroup}>
            <label className={styles.label}>
              {field.label} {field.required && <span className={styles.required}>*</span>}
            </label>
            <div className={styles.vendorList}>
              <textarea
                className={`${styles.textarea} ${error ? styles.error : ''}`}
                value={value}
                onChange={(e) => handleInputChange(field.id, e.target.value)}
                placeholder="Enter vendor names, one per line:&#10;Vendor 1&#10;Vendor 2&#10;Vendor 3"
                rows={4}
              />
              <small className={styles.helpText}>
                Enter at least 3 vendors, one per line
              </small>
            </div>
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );

      case 'approval_list':
        return (
          <div key={field.id} className={styles.fieldGroup}>
            <label className={styles.label}>
              {field.label} {field.required && <span className={styles.required}>*</span>}
            </label>
            <div className={styles.approvalList}>
              {['PMO', 'Finance', 'Contracts', 'EVP', 'President'].map(approver => (
                <label key={approver} className={styles.approvalItem}>
                  <input
                    type="checkbox"
                    checked={formData[field.id]?.includes(approver) || false}
                    onChange={(e) => {
                      const current = formData[field.id] || [];
                      const updated = e.target.checked 
                        ? [...current, approver]
                        : current.filter(a => a !== approver);
                      handleInputChange(field.id, updated);
                    }}
                  />
                  <span>{approver}</span>
                </label>
              ))}
            </div>
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );

      default:
        return (
          <div key={field.id} className={styles.fieldGroup}>
            <label className={styles.label}>
              {field.label} {field.required && <span className={styles.required}>*</span>}
            </label>
            <input
              type="text"
              className={`${styles.input} ${error ? styles.error : ''}`}
              value={value}
              onChange={(e) => handleInputChange(field.id, e.target.value)}
              placeholder={field.placeholder}
            />
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );
    }
  };

  return (
    <div className={styles.formContainer}>
      <div className={styles.formHeader}>
        <h3>{config.title}</h3>
        <p>{config.description}</p>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.formBody}>
          {config.fields.map(renderField)}
        </div>

        <div className={styles.formFooter}>
          <button
            type="submit"
            className={styles.submitButton}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Processing...' : 'Continue'}
            {!isSubmitting && <Check size={16} />}
          </button>
        </div>
      </form>

      {canGenerate && (
        <div className={styles.generateSection}>
          <div className={styles.generateCard}>
            <h4>Ready to generate your PMO package</h4>
            <p>All required information has been collected. Generate your New Supplier Agreement – PMO document.</p>
            <button
              onClick={onGenerateAgreement}
              className={styles.generateButton}
              disabled={isGenerating}
            >
              {isGenerating ? 'Generating...' : 'Generate New Supplier Agreement – PMO'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DynamicForm;
