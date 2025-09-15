
// lib/procurementValidation.js - Core validation system for procurement flow

/**
 * Core mandatory fields that must be validated before proceeding
 */
export const MANDATORY_CORE_FIELDS = [
  'project_name',
  'project_lead', 
  'budget',
  'product_urgency',
  'time_of_delivery'
];

/**
 * Validates and normalizes project name
 * @param {string} name - Raw project name input
 * @returns {object} - {valid: boolean, normalized: string, error?: string}
 */
export function validateProjectName(name) {
  if (!name || typeof name !== 'string') {
    return { valid: false, error: 'Project name is required' };
  }
  
  const normalized = name.trim().replace(/\s+/g, ' ');
  
  if (normalized.length < 2) {
    return { valid: false, error: 'Project name must be at least 2 characters' };
  }
  
  if (normalized.length > 120) {
    return { valid: false, error: 'Project name must be 120 characters or less' };
  }
  
  return { valid: true, normalized };
}

/**
 * Validates and normalizes project lead
 * @param {string} lead - Raw project lead input
 * @returns {object} - {valid: boolean, normalized: string, error?: string}
 */
export function validateProjectLead(lead) {
  if (!lead || typeof lead !== 'string') {
    return { valid: false, error: 'Project lead is required' };
  }
  
  const normalized = lead.trim();
  
  if (normalized.length === 0) {
    return { valid: false, error: 'Project lead cannot be empty' };
  }
  
  return { valid: true, normalized };
}

/**
 * Validates and normalizes budget input
 * @param {string|object} budget - Raw budget input
 * @returns {object} - {valid: boolean, normalized: object, error?: string}
 */
export function validateBudget(budget) {
  const defaultBudget = {
    amount: null,
    currency: 'USD',
    type: 'exact',
    min: null,
    max: null
  };

  if (!budget) {
    return { valid: false, error: 'Budget is required' };
  }

  // If already an object, validate structure
  if (typeof budget === 'object') {
    const { amount, currency = 'USD', type = 'exact', min, max } = budget;
    
    if (type === 'exact' && (!amount || amount <= 0)) {
      return { valid: false, error: 'Exact budget amount must be greater than 0' };
    }
    
    if (type === 'max' && (!max || max <= 0)) {
      return { valid: false, error: 'Maximum budget must be greater than 0' };
    }
    
    if (type === 'min' && (!min || min <= 0)) {
      return { valid: false, error: 'Minimum budget must be greater than 0' };
    }
    
    if (type === 'range' && (!min || !max || min <= 0 || max <= 0 || min >= max)) {
      return { valid: false, error: 'Range budget must have valid min and max values' };
    }
    
    return { 
      valid: true, 
      normalized: { amount, currency, type, min, max } 
    };
  }

  // Parse string input
  const budgetStr = budget.toString().trim().toLowerCase();
  
  // Extract currency (default USD)
  let currency = 'USD';
  const currencyMatch = budgetStr.match(/(usd|eur|gbp|cad|aud|jpy|inr)/);
  if (currencyMatch) {
    currency = currencyMatch[0].toUpperCase();
  }
  
  // Extract numbers
  const numbers = budgetStr.match(/[\d,]+\.?\d*/g);
  if (!numbers || numbers.length === 0) {
    return { valid: false, error: 'Budget must contain a valid amount' };
  }
  
  const amounts = numbers.map(n => parseFloat(n.replace(/,/g, '')));
  
  // Parse different budget formats
  if (budgetStr.includes('under') || budgetStr.includes('max') || budgetStr.includes('up to')) {
    return {
      valid: true,
      normalized: {
        ...defaultBudget,
        currency,
        type: 'max',
        max: amounts[0]
      }
    };
  }
  
  if (budgetStr.includes('~') || budgetStr.includes('about') || budgetStr.includes('around')) {
    return {
      valid: true,
      normalized: {
        ...defaultBudget,
        currency,
        type: 'exact',
        amount: amounts[0]
      }
    };
  }
  
  if (budgetStr.includes('-') || budgetStr.includes('to') || budgetStr.includes('range')) {
    if (amounts.length >= 2) {
      return {
        valid: true,
        normalized: {
          ...defaultBudget,
          currency,
          type: 'range',
          min: Math.min(amounts[0], amounts[1]),
          max: Math.max(amounts[0], amounts[1])
        }
      };
    }
  }
  
  // Default to exact amount
  return {
    valid: true,
    normalized: {
      ...defaultBudget,
      currency,
      type: 'exact',
      amount: amounts[0]
    }
  };
}

/**
 * Validates and normalizes product urgency
 * @param {string} urgency - Raw urgency input
 * @returns {object} - {valid: boolean, normalized: string, error?: string}
 */
export function validateProductUrgency(urgency) {
  if (!urgency || typeof urgency !== 'string') {
    return { valid: false, error: 'Product urgency is required' };
  }
  
  const urgencyStr = urgency.trim().toLowerCase();
  
  // Map natural language to standardized values
  const urgencyMap = {
    'asap': 'ASAP',
    'right away': 'ASAP',
    'today': 'ASAP',
    'urgent': 'ASAP',
    'immediately': 'ASAP',
    'this week': '1_week',
    'within a week': '1_week',
    '1 week': '1_week',
    '2-3 weeks': '2_4_weeks',
    '2 to 3 weeks': '2_4_weeks',
    '2-4 weeks': '2_4_weeks',
    '2 to 4 weeks': '2_4_weeks',
    'next month': 'over_1_month',
    'over a month': 'over_1_month',
    '1 month': 'over_1_month',
    'flexible': 'over_1_month',
    'no rush': 'over_1_month'
  };
  
  const normalized = urgencyMap[urgencyStr] || urgencyStr;
  
  const validValues = ['ASAP', '1_week', '2_4_weeks', 'over_1_month'];
  
  if (!validValues.includes(normalized)) {
    return { 
      valid: false, 
      error: `Urgency must be one of: ${validValues.join(', ')}` 
    };
  }
  
  return { valid: true, normalized };
}

/**
 * Validates and normalizes delivery date
 * @param {string} date - Raw date input
 * @returns {object} - {valid: boolean, normalized: string, error?: string}
 */
export function validateTimeOfDelivery(date) {
  if (!date || typeof date !== 'string') {
    return { valid: false, error: 'Delivery date is required' };
  }
  
  const dateStr = date.trim();
  
  // Try to parse various date formats
  let parsedDate;
  
  // ISO format (YYYY-MM-DD)
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    parsedDate = new Date(dateStr);
  }
  // Relative dates
  else if (dateStr.includes('day')) {
    const days = parseInt(dateStr.match(/\d+/)?.[0] || '0');
    if (days > 0) {
      parsedDate = new Date();
      parsedDate.setDate(parsedDate.getDate() + days);
    }
  }
  // "in X days" format
  else if (dateStr.startsWith('in ')) {
    const days = parseInt(dateStr.match(/\d+/)?.[0] || '0');
    if (days > 0) {
      parsedDate = new Date();
      parsedDate.setDate(parsedDate.getDate() + days);
    }
  }
  // "by [month] [day]" format
  else if (dateStr.startsWith('by ')) {
    const datePart = dateStr.substring(3).trim();
    // Try to parse as "Oct 15" or "October 15" format
    const monthDayMatch = datePart.match(/(\w+)\s+(\d+)/);
    if (monthDayMatch) {
      const [, month, day] = monthDayMatch;
      const currentYear = new Date().getFullYear();
      parsedDate = new Date(`${month} ${day}, ${currentYear}`);
      
      // If the date is in the past, try next year
      if (parsedDate < new Date()) {
        parsedDate = new Date(`${month} ${day}, ${currentYear + 1}`);
      }
    } else {
      parsedDate = new Date(datePart);
    }
  }
  // "[month] [day]th" format (e.g., "Sep 25th")
  else if (/\w+\s+\d+th?/.test(dateStr)) {
    const monthDayMatch = dateStr.match(/(\w+)\s+(\d+)th?/);
    if (monthDayMatch) {
      const [, month, day] = monthDayMatch;
      const currentYear = new Date().getFullYear();
      parsedDate = new Date(`${month} ${day}, ${currentYear}`);
      
      // If the date is in the past, try next year
      if (parsedDate < new Date()) {
        parsedDate = new Date(`${month} ${day}, ${currentYear + 1}`);
      }
    }
  }
  // "[month] [day]" format (e.g., "Oct 15")
  else if (/\w+\s+\d+$/.test(dateStr)) {
    const monthDayMatch = dateStr.match(/(\w+)\s+(\d+)$/);
    if (monthDayMatch) {
      const [, month, day] = monthDayMatch;
      const currentYear = new Date().getFullYear();
      parsedDate = new Date(`${month} ${day}, ${currentYear}`);
      
      // If the date is in the past, try next year
      if (parsedDate < new Date()) {
        parsedDate = new Date(`${month} ${day}, ${currentYear + 1}`);
      }
    }
  }
  // Try parsing as regular date
  else {
    parsedDate = new Date(dateStr);
  }
  
  if (!parsedDate || isNaN(parsedDate.getTime())) {
    return { 
      valid: false, 
      error: 'Please provide a valid date (e.g., "2024-12-25", "in 10 days", "by Oct 15")' 
    };
  }
  
  // Check if date is in the past (allow today)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  if (parsedDate < today) {
    return { 
      valid: false, 
      error: 'Delivery date cannot be in the past' 
    };
  }
  
  // Format as ISO date string
  const isoDate = parsedDate.toISOString().split('T')[0];
  
  return { valid: true, normalized: isoDate };
}

/**
 * Validates all mandatory core fields
 * @param {object} data - Object containing all field values
 * @returns {object} - {valid: boolean, errors: object, normalized: object}
 */
export function validateCoreFields(data) {
  const errors = {};
  const normalized = {};
  
  // Validate each mandatory field
  const projectNameResult = validateProjectName(data.project_name);
  if (!projectNameResult.valid) {
    errors.project_name = projectNameResult.error;
  } else {
    normalized.project_name = projectNameResult.normalized;
  }
  
  const projectLeadResult = validateProjectLead(data.project_lead);
  if (!projectLeadResult.valid) {
    errors.project_lead = projectLeadResult.error;
  } else {
    normalized.project_lead = projectLeadResult.normalized;
  }
  
  const budgetResult = validateBudget(data.budget);
  if (!budgetResult.valid) {
    errors.budget = budgetResult.error;
  } else {
    normalized.budget = budgetResult.normalized;
  }
  
  const urgencyResult = validateProductUrgency(data.product_urgency);
  if (!urgencyResult.valid) {
    errors.product_urgency = urgencyResult.error;
  } else {
    normalized.product_urgency = urgencyResult.normalized;
  }
  
  const deliveryResult = validateTimeOfDelivery(data.time_of_delivery);
  if (!deliveryResult.valid) {
    errors.time_of_delivery = deliveryResult.error;
  } else {
    normalized.time_of_delivery = deliveryResult.normalized;
  }
  
  const isValid = Object.keys(errors).length === 0;
  
  return {
    valid: isValid,
    errors,
    normalized
  };
}

/**
 * Generates missing fields message for user
 * @param {object} errors - Validation errors object
 * @returns {string} - User-friendly message
 */
export function generateMissingFieldsMessage(errors) {
  const missingFields = Object.keys(errors);
  
  if (missingFields.length === 0) {
    return '';
  }
  
  const fieldLabels = {
    project_name: 'Project Name',
    project_lead: 'Project Lead', 
    budget: 'Budget',
    product_urgency: 'Product Urgency',
    time_of_delivery: 'Delivery Date'
  };
  
  const fieldList = missingFields.map(field => fieldLabels[field] || field).join(', ');
  
  return `To proceed, I still need: ${fieldList}. Let's capture those now.`;
}

/**
 * Creates the standardized output contract
 * @param {object} coreData - Validated core data
 * @param {object} requestData - Request/category data
 * @param {object} preferences - User preferences
 * @param {array} assumptions - Any assumptions made
 * @returns {object} - Standardized JSON output
 */
export function createOutputContract(coreData, requestData = {}, preferences = {}, assumptions = []) {
  return {
    core: {
      project_name: coreData.project_name || '',
      project_lead: coreData.project_lead || '',
      budget: coreData.budget || { amount: null, currency: 'USD', type: 'exact', min: null, max: null },
      product_urgency: coreData.product_urgency || '',
      time_of_delivery: coreData.time_of_delivery || ''
    },
    request: {
      category: requestData.category || 'other',
      specs: requestData.specs || {}
    },
    preferences: {
      preferred_brands: preferences.preferred_brands || [],
      disallowed_brands: preferences.disallowed_brands || [],
      region_delivery: preferences.region_delivery || '',
      compliance_or_constraints: preferences.compliance_or_constraints || ''
    },
    assumptions: assumptions || []
  };
}
