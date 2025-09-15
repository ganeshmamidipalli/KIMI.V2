// components/ProcurementForm.js - Dynamic form for procurement validation
import { useState, useEffect } from 'react';
import styles from './ProcurementForm.module.css';

const ProcurementForm = ({ 
  missingFields = [], 
  onSubmit, 
  onCancel, 
  category = 'other',
  initialData = {} 
}) => {
  
  const [formData, setFormData] = useState({
    project_name: initialData?.project_name || '',
    project_lead: initialData?.project_lead || '',
    budget: initialData?.budget || '',
    product_urgency: initialData?.product_urgency || '',
    time_of_delivery: initialData?.time_of_delivery || '',
    ...(initialData || {})
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showProductSpecs, setShowProductSpecs] = useState(false);

  // Enhanced product-specific specs with more categories
  const getProductSpecs = (cat) => {
    const specsTemplates = {
      laptop: {
        quantity: { type: 'number', label: 'Quantity', default: 1, min: 1 },
        os: { type: 'select', label: 'Operating System', options: ['Windows', 'macOS', 'Linux', 'ChromeOS', 'No Preference'] },
        cpu: { type: 'select', label: 'CPU', options: ['Intel i5', 'Intel i7', 'Intel i9', 'Ryzen 5', 'Ryzen 7', 'Apple M2', 'Apple M3', 'No Preference'] },
        ram_gb: { type: 'select', label: 'RAM (GB)', options: [8, 16, 32, 64, 'No Preference'] },
        storage_type: { type: 'select', label: 'Storage Type', options: ['SSD', 'NVMe', 'HDD', 'No Preference'] },
        storage_size_gb: { type: 'select', label: 'Storage Size (GB)', options: [256, 512, 1000, 2000, 'No Preference'] },
        screen_size_inches: { type: 'select', label: 'Screen Size (inches)', options: [13, 14, 15, 16, 17, 'No Preference'] },
        resolution: { type: 'select', label: 'Resolution', options: ['FHD', 'QHD', '4K', 'No Preference'] },
        gpu: { type: 'select', label: 'Graphics', options: ['Integrated', 'Entry', 'Mid', 'High', 'No Preference'] },
        warranty_years: { type: 'select', label: 'Warranty (years)', options: [1, 2, 3, 4, 5] }
      },
      monitor: {
        quantity: { type: 'number', label: 'Quantity', default: 1, min: 1 },
        size_inches: { type: 'select', label: 'Size (inches)', options: [24, 27, 32, 34, 43, 'No Preference'] },
        resolution: { type: 'select', label: 'Resolution', options: ['FHD', 'QHD', '4K', 'Ultrawide', 'No Preference'] },
        refresh_rate: { type: 'select', label: 'Refresh Rate (Hz)', options: [60, 75, 120, 144, 240, 'No Preference'] },
        panel_type: { type: 'select', label: 'Panel Type', options: ['IPS', 'VA', 'TN', 'OLED', 'No Preference'] },
        connectivity: { type: 'checkbox', label: 'Connectivity', options: ['HDMI', 'DisplayPort', 'USB-C', 'VGA'] },
        ergonomics: { type: 'checkbox', label: 'Ergonomics', options: ['Height Adjustable', 'Tilt', 'Swivel', 'VESA Mount'] },
        curvature: { type: 'select', label: 'Curvature', options: ['Flat', '1000R', '1500R', '1800R', 'No Preference'] },
        aspect_ratio: { type: 'select', label: 'Aspect Ratio', options: ['16:9', '21:9', '32:9', '4:3', 'No Preference'] }
      },
      phone: {
        quantity: { type: 'number', label: 'Quantity', default: 1, min: 1 },
        os: { type: 'select', label: 'Operating System', options: ['iOS', 'Android', 'No Preference'] },
        storage_gb: { type: 'select', label: 'Storage (GB)', options: [64, 128, 256, 512, 1000, 'No Preference'] },
        ram_gb: { type: 'select', label: 'RAM (GB)', options: [4, 6, 8, 12, 16, 'No Preference'] },
        screen_size: { type: 'select', label: 'Screen Size (inches)', options: [5.5, 6.1, 6.7, 6.9, 'No Preference'] },
        camera_mp: { type: 'select', label: 'Camera (MP)', options: [12, 48, 64, 108, 'No Preference'] },
        battery_mah: { type: 'select', label: 'Battery (mAh)', options: [3000, 4000, 5000, 6000, 'No Preference'] },
        connectivity: { type: 'checkbox', label: 'Connectivity', options: ['5G', 'WiFi 6', 'Bluetooth 5.0', 'NFC'] },
        screen_type: { type: 'select', label: 'Screen Type', options: ['LCD', 'OLED', 'AMOLED', 'No Preference'] },
        processor: { type: 'select', label: 'Processor', options: ['Snapdragon', 'Exynos', 'A-series', 'Kirin', 'No Preference'] }
      },
      server: {
        quantity: { type: 'number', label: 'Quantity', default: 1, min: 1 },
        cpu_cores: { type: 'select', label: 'CPU Cores', options: [4, 8, 16, 32, 64, 'No Preference'] },
        ram_gb: { type: 'select', label: 'RAM (GB)', options: [16, 32, 64, 128, 256, 512, 'No Preference'] },
        storage_type: { type: 'select', label: 'Storage Type', options: ['SSD', 'HDD', 'NVMe', 'No Preference'] },
        storage_size_gb: { type: 'select', label: 'Storage Size (GB)', options: [500, 1000, 2000, 4000, 8000, 'No Preference'] },
        form_factor: { type: 'select', label: 'Form Factor', options: ['1U', '2U', '4U', 'Tower', 'No Preference'] },
        power_supply: { type: 'select', label: 'Power Supply', options: ['Single', 'Redundant', 'No Preference'] },
        network: { type: 'select', label: 'Network Speed', options: ['1Gbps', '10Gbps', '25Gbps', 'No Preference'] },
        processor_brand: { type: 'select', label: 'Processor Brand', options: ['Intel', 'AMD', 'ARM', 'No Preference'] },
        raid_config: { type: 'select', label: 'RAID Configuration', options: ['RAID 1', 'RAID 5', 'RAID 10', 'No RAID', 'No Preference'] },
        warranty_years: { type: 'select', label: 'Warranty (years)', options: [1, 3, 5, 7] }
      },
      camera: {
        quantity: { type: 'number', label: 'Quantity', default: 1, min: 1 },
        camera_type: { type: 'select', label: 'Camera Type', options: ['IP Camera', 'Analog Camera', 'PTZ Camera', 'Thermal Camera', 'No Preference'] },
        resolution: { type: 'select', label: 'Resolution', options: ['720p', '1080p', '4K', '8K', 'No Preference'] },
        night_vision: { type: 'select', label: 'Night Vision', options: ['Yes', 'No', 'IR LED', 'Thermal', 'No Preference'] },
        field_of_view: { type: 'select', label: 'Field of View', options: ['90°', '110°', '130°', '180°', '360°', 'No Preference'] },
        storage: { type: 'select', label: 'Storage', options: ['SD Card', 'Cloud', 'NVR', 'Local Storage', 'No Preference'] },
        connectivity: { type: 'checkbox', label: 'Connectivity', options: ['WiFi', 'Ethernet', 'PoE', 'Wireless'] },
        weather_resistance: { type: 'select', label: 'Weather Resistance', options: ['IP65', 'IP66', 'IP67', 'Indoor Only', 'No Preference'] },
        mounting: { type: 'select', label: 'Mounting', options: ['Wall Mount', 'Ceiling Mount', 'Pole Mount', 'Flexible', 'No Preference'] },
        power_supply: { type: 'select', label: 'Power Supply', options: ['AC', 'DC', 'Battery', 'Solar', 'No Preference'] },
        warranty_years: { type: 'select', label: 'Warranty (years)', options: [1, 2, 3, 5] }
      },
      network: {
        quantity: { type: 'number', label: 'Quantity', default: 1, min: 1 },
        device_type: { type: 'select', label: 'Device Type', options: ['Router', 'Switch', 'Firewall', 'Access Point', 'Modem', 'No Preference'] },
        ports: { type: 'select', label: 'Number of Ports', options: [4, 8, 16, 24, 48, 'No Preference'] },
        speed: { type: 'select', label: 'Speed', options: ['1Gbps', '10Gbps', '25Gbps', '100Gbps', 'No Preference'] },
        wifi_standard: { type: 'select', label: 'WiFi Standard', options: ['WiFi 5', 'WiFi 6', 'WiFi 6E', 'WiFi 7', 'No Preference'] },
        management: { type: 'select', label: 'Management', options: ['Web', 'CLI', 'SNMP', 'Cloud', 'No Preference'] },
        power_consumption: { type: 'select', label: 'Power Consumption', options: ['Low', 'Medium', 'High', 'No Preference'] },
        rack_mountable: { type: 'select', label: 'Rack Mountable', options: ['Yes', 'No', 'Optional', 'No Preference'] },
        redundancy: { type: 'select', label: 'Redundancy', options: ['Single', 'Redundant', 'HA', 'No Preference'] },
        warranty_years: { type: 'select', label: 'Warranty (years)', options: [1, 3, 5, 7] }
      },
      storage: {
        quantity: { type: 'number', label: 'Quantity', default: 1, min: 1 },
        storage_type: { type: 'select', label: 'Storage Type', options: ['NAS', 'SAN', 'DAS', 'Cloud Storage', 'No Preference'] },
        capacity_tb: { type: 'select', label: 'Capacity (TB)', options: [1, 2, 4, 8, 16, 32, 64, 'No Preference'] },
        drive_type: { type: 'select', label: 'Drive Type', options: ['HDD', 'SSD', 'NVMe', 'Hybrid', 'No Preference'] },
        raid_level: { type: 'select', label: 'RAID Level', options: ['RAID 0', 'RAID 1', 'RAID 5', 'RAID 6', 'RAID 10', 'No Preference'] },
        connectivity: { type: 'checkbox', label: 'Connectivity', options: ['Ethernet', 'Fibre Channel', 'iSCSI', 'USB'] },
        bays: { type: 'select', label: 'Drive Bays', options: [2, 4, 8, 12, 16, 24, 'No Preference'] },
        hot_swap: { type: 'select', label: 'Hot Swap', options: ['Yes', 'No', 'No Preference'] },
        backup_software: { type: 'select', label: 'Backup Software', options: ['Included', 'Third Party', 'None', 'No Preference'] },
        warranty_years: { type: 'select', label: 'Warranty (years)', options: [1, 3, 5, 7] }
      },
      other: {
        quantity: { type: 'number', label: 'Quantity', default: 1, min: 1 },
        product_type: { type: 'select', label: 'Product Type', options: ['Hardware', 'Software', 'Service', 'Accessory', 'No Preference'] },
        specifications: { type: 'textarea', label: 'Custom Specifications', placeholder: 'Enter specific requirements...' },
        compatibility: { type: 'checkbox', label: 'Compatibility', options: ['Windows', 'macOS', 'Linux', 'Cross-platform'] },
        warranty_years: { type: 'select', label: 'Warranty (years)', options: [1, 2, 3, 5] },
        support_level: { type: 'select', label: 'Support Level', options: ['Basic', 'Standard', 'Premium', '24x7', 'No Preference'] }
      }
    };
    return specsTemplates[cat] || specsTemplates.other;
  };

  const productSpecs = getProductSpecs(category);

  // Initialize product specs in form data
  useEffect(() => {
    const specs = {};
    Object.keys(productSpecs).forEach(key => {
      if (productSpecs[key].type === 'checkbox') {
        specs[key] = [];
      } else {
        specs[key] = productSpecs[key].default || '';
      }
    });
    setFormData(prev => ({ ...prev, ...specs }));
  }, [category]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleCheckboxChange = (field, value, checked) => {
    setFormData(prev => ({
      ...prev,
      [field]: checked 
        ? [...(prev[field] || []), value]
        : (prev[field] || []).filter(item => item !== value)
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    
    // Validate core fields
    if (missingFields.includes('project_name') && !formData.project_name.trim()) {
      newErrors.project_name = 'Project name is required';
    }
    if (missingFields.includes('project_lead') && !formData.project_lead.trim()) {
      newErrors.project_lead = 'Project lead is required';
    }
    if (missingFields.includes('budget') && !formData.budget.trim()) {
      newErrors.budget = 'Budget is required';
    }
    if (missingFields.includes('product_urgency') && !formData.product_urgency.trim()) {
      newErrors.product_urgency = 'Product urgency is required';
    }
    if (missingFields.includes('time_of_delivery') && !formData.time_of_delivery.trim()) {
      newErrors.time_of_delivery = 'Delivery date is required';
    }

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
      await onSubmit(formData);
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderField = (field, config) => {
    const value = formData[field] || '';
    const error = errors[field];

    switch (config.type) {
      case 'select':
        return (
          <div key={field} className={styles.fieldGroup}>
            <label className={styles.label}>{config.label}</label>
            <select
              className={`${styles.select} ${error ? styles.error : ''}`}
              value={value}
              onChange={(e) => handleInputChange(field, e.target.value)}
            >
              <option value="">Select {config.label}</option>
              {config.options.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );

      case 'checkbox':
        return (
          <div key={field} className={styles.fieldGroup}>
            <label className={styles.label}>{config.label}</label>
            <div className={styles.checkboxGroup}>
              {config.options.map(option => (
                <label key={option} className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={(value || []).includes(option)}
                    onChange={(e) => handleCheckboxChange(field, option, e.target.checked)}
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </div>
        );

      case 'number':
        return (
          <div key={field} className={styles.fieldGroup}>
            <label className={styles.label}>{config.label}</label>
            <input
              type="number"
              className={`${styles.input} ${error ? styles.error : ''}`}
              value={value}
              min={config.min || 1}
              onChange={(e) => handleInputChange(field, e.target.value)}
            />
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );

      case 'textarea':
        return (
          <div key={field} className={styles.fieldGroup}>
            <label className={styles.label}>{config.label}</label>
            <textarea
              className={`${styles.textarea} ${error ? styles.error : ''}`}
              value={value}
              onChange={(e) => handleInputChange(field, e.target.value)}
              placeholder={config.placeholder || `Enter ${config.label.toLowerCase()}`}
              rows={4}
            />
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );

      default:
        return (
          <div key={field} className={styles.fieldGroup}>
            <label className={styles.label}>{config.label}</label>
            <input
              type="text"
              className={`${styles.input} ${error ? styles.error : ''}`}
              value={value}
              onChange={(e) => handleInputChange(field, e.target.value)}
              placeholder={`Enter ${config.label.toLowerCase()}`}
            />
            {error && <span className={styles.errorText}>{error}</span>}
          </div>
        );
    }
  };

  return (
    <div className={styles.formContainer}>
      <div className={styles.formHeader}>
        <h4>Quick Details</h4>
        <p>Fill in these essential details to proceed:</p>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        {/* Core Mandatory Fields */}
        <div className={styles.section}>
          <h5 className={styles.sectionTitle}>Required</h5>
          
          {missingFields.includes('project_name') && (
            <div className={styles.fieldGroup}>
              <label className={styles.label}>Project Name *</label>
              <input
                type="text"
                className={`${styles.input} ${errors.project_name ? styles.error : ''}`}
                value={formData.project_name}
                onChange={(e) => handleInputChange('project_name', e.target.value)}
                placeholder="Enter project name (2-120 characters)"
                maxLength={120}
              />
              {errors.project_name && <span className={styles.errorText}>{errors.project_name}</span>}
            </div>
          )}

          {missingFields.includes('project_lead') && (
            <div className={styles.fieldGroup}>
              <label className={styles.label}>Project Lead *</label>
              <input
                type="text"
                className={`${styles.input} ${errors.project_lead ? styles.error : ''}`}
                value={formData.project_lead}
                onChange={(e) => handleInputChange('project_lead', e.target.value)}
                placeholder="Enter project lead name or email"
              />
              {errors.project_lead && <span className={styles.errorText}>{errors.project_lead}</span>}
            </div>
          )}

          {missingFields.includes('budget') && (
            <div className={styles.fieldGroup}>
              <label className={styles.label}>Budget *</label>
              <input
                type="text"
                className={`${styles.input} ${errors.budget ? styles.error : ''}`}
                value={formData.budget}
                onChange={(e) => handleInputChange('budget', e.target.value)}
                placeholder="e.g., $1500, under $2000, $1000-5000"
              />
              {errors.budget && <span className={styles.errorText}>{errors.budget}</span>}
            </div>
          )}

          {missingFields.includes('product_urgency') && (
            <div className={styles.fieldGroup}>
              <label className={styles.label}>Product Urgency *</label>
              <select
                className={`${styles.select} ${errors.product_urgency ? styles.error : ''}`}
                value={formData.product_urgency}
                onChange={(e) => handleInputChange('product_urgency', e.target.value)}
              >
                <option value="">Select urgency level</option>
                <option value="ASAP">ASAP (Right away)</option>
                <option value="1_week">1 week</option>
                <option value="2_4_weeks">2-4 weeks</option>
                <option value="over_1_month">Over 1 month</option>
              </select>
              {errors.product_urgency && <span className={styles.errorText}>{errors.product_urgency}</span>}
            </div>
          )}

          {missingFields.includes('time_of_delivery') && (
            <div className={styles.fieldGroup}>
              <label className={styles.label}>Delivery Date *</label>
              <input
                type="date"
                className={`${styles.input} ${errors.time_of_delivery ? styles.error : ''}`}
                value={formData.time_of_delivery}
                onChange={(e) => handleInputChange('time_of_delivery', e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
              {errors.time_of_delivery && <span className={styles.errorText}>{errors.time_of_delivery}</span>}
            </div>
          )}
        </div>

        {/* Product-Specific Specs */}
        {Object.keys(productSpecs).length > 0 && (
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <h5 className={styles.sectionTitle}>Specifications (Optional)</h5>
              <button
                type="button"
                className={styles.toggleButton}
                onClick={() => setShowProductSpecs(!showProductSpecs)}
              >
                {showProductSpecs ? 'Hide' : 'More'}
              </button>
            </div>
            
            {showProductSpecs && (
              <div className={styles.specsGrid}>
                {Object.entries(productSpecs).map(([field, config]) => 
                  renderField(field, config)
                )}
              </div>
            )}
          </div>
        )}

        {/* Form Actions */}
        <div className={styles.formActions}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={styles.submitButton}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Submitting...' : 'Submit Request'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProcurementForm;
