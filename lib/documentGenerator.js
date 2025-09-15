// lib/documentGenerator.js - New Supplier Agreement document generator
import { procurementFlowManager } from './procurementFlowManager.js';

export class DocumentGenerator {
  constructor() {
    this.template = null;
  }

  // Generate New Supplier Agreement document
  async generateSupplierAgreement(flowData, userData = null) {
    try {
      const documentData = this.prepareDocumentData(flowData, userData);
      const document = this.createDocumentStructure(documentData);
      
      return {
        success: true,
        document,
        metadata: {
          generatedAt: new Date().toISOString(),
          version: '1.0',
          type: 'New Supplier Agreement - PMO'
        }
      };
    } catch (error) {
      console.error('Error generating supplier agreement:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Prepare document data from flow data
  prepareDocumentData(flowData, userData) {
    const now = new Date();
    
    return {
      // Header information
      title: 'New Supplier Agreement - PMO',
      generatedDate: now.toLocaleDateString(),
      generatedTime: now.toLocaleTimeString(),
      
      // Project information
      projectName: flowData.project_name || 'Unnamed Project',
      projectLead: flowData.project_manager || flowData.project_lead || 'TBD',
      program: flowData.program || 'Applied Research',
      projectsSupported: flowData.projects_supported || ['CASPER'],
      
      // Technical POC
      kmiTechnicalPOC: flowData.kmi_technical_poc || userData?.personal_info?.name || 'TBD',
      
      // Cost information
      estimatedCost: flowData.budget || flowData.estimated_cost || flowData.budget_total || 0,
      currency: flowData.currency || 'USD',
      
      // Period of Performance
      popStart: flowData.pop_start || flowData.delivery_window_start || now.toISOString().split('T')[0],
      popEnd: flowData.pop_end || flowData.delivery_window_end || this.addMonths(now, 1).toISOString().split('T')[0],
      
      // Bidding information
      biddingType: flowData.bidding_type || 'Competitive',
      vendorCount: flowData.vendors?.length || 0,
      
      // Vendors
      vendors: this.formatVendors(flowData.vendors || []),
      
      // SOW information
      sowFile: flowData.sow_file || null,
      sowDescription: flowData.sow_description || 'Statement of Work attached',
      
      // Additional POCs
      additionalPOCs: flowData.additional_pocs || [],
      
      // Selection rationale
      selectionRationale: flowData.selection_rationale || 'Based on competitive analysis',
      
      // Additional fields from discover step
      description: flowData.description || '',
      category: flowData.category || '',
      quantity: flowData.quantity || 1,
      urgency: flowData.urgency || 'normal',
      deliveryTimeDays: flowData.delivery_time_days || 30,
      
      // Approvals
      approvals: this.formatApprovals(flowData.approvals || {}),
      
      // Attachments
      attachments: this.formatAttachments(flowData.attachments || []),
      
      // Policy compliance
      policyCompliance: this.checkPolicyCompliance(flowData),
      
      // User information
      userInfo: {
        name: userData?.personal_info?.name || 'Unknown User',
        email: userData?.personal_info?.email || 'unknown@example.com',
        title: userData?.personal_info?.title || 'User'
      }
    };
  }

  // Create document structure
  createDocumentStructure(data) {
    return {
      sections: [
        {
          title: 'Executive Summary',
          content: this.generateExecutiveSummary(data)
        },
        {
          title: 'Project Information',
          content: this.generateProjectInfo(data)
        },
        {
          title: 'Specifications and Requirements',
          content: this.generateSpecifications(data)
        },
        {
          title: 'Vendor Analysis',
          content: this.generateVendorAnalysis(data)
        },
        {
          title: 'Cost Breakdown',
          content: this.generateCostBreakdown(data)
        },
        {
          title: 'Period of Performance',
          content: this.generatePOPInfo(data)
        },
        {
          title: 'Approval Requirements',
          content: this.generateApprovalInfo(data)
        },
        {
          title: 'Attachments',
          content: this.generateAttachmentsInfo(data)
        },
        {
          title: 'Policy Compliance',
          content: this.generatePolicyCompliance(data)
        }
      ],
      summary: this.generateDocumentSummary(data)
    };
  }

  // Generate executive summary
  generateExecutiveSummary(data) {
    return `This New Supplier Agreement outlines the procurement of ${data.projectName} for the ${data.program} program. The project is led by ${data.projectLead} with technical oversight by ${data.kmiTechnicalPOC}. 

The procurement follows a ${data.biddingType.toLowerCase()} bidding process with ${data.vendorCount} vendors evaluated. The estimated total cost is ${data.currency} ${data.estimatedCost.toLocaleString()}, with a period of performance from ${data.popStart} to ${data.popEnd}.

${data.selectionRationale}`;
  }

  // Generate project information
  generateProjectInfo(data) {
    return `**Project Name:** ${data.projectName}
**Project Lead:** ${data.projectLead}
**Program:** ${data.program}
**Projects Supported:** ${data.projectsSupported.join(', ')}
**KMI Technical POC:** ${data.kmiTechnicalPOC}
**Generated By:** ${data.userInfo.name} (${data.userInfo.email})
**Generated On:** ${data.generatedDate} at ${data.generatedTime}`;
  }

  // Generate specifications
  generateSpecifications(data) {
    const specs = [];
    
    if (data.description) {
      specs.push(`**Requirements:** ${data.description}`);
    }
    
    if (data.category) {
      specs.push(`**Category:** ${data.category}`);
    }
    
    if (data.quantity) {
      specs.push(`**Quantity:** ${data.quantity}`);
    }
    
    if (data.urgency) {
      specs.push(`**Urgency:** ${data.urgency}`);
    }
    
    if (data.deliveryTimeDays) {
      specs.push(`**Delivery Time:** ${data.deliveryTimeDays} days`);
    }
    
    return specs.join('\n') || 'Specifications to be detailed in Statement of Work.';
  }

  // Generate vendor analysis
  generateVendorAnalysis(data) {
    if (!data.vendors || data.vendors.length === 0) {
      return 'No vendor information available.';
    }

    const vendorList = data.vendors.map((vendor, index) => 
      `${index + 1}. **${vendor.name}**
   - Contact: ${vendor.poc_name || 'N/A'}
   - Email: ${vendor.email || 'N/A'}
   - Address: ${vendor.address || 'N/A'}`
    ).join('\n\n');

    return `**Bidding Type:** ${data.biddingType}
**Number of Vendors:** ${data.vendorCount}

**Vendor List:**
${vendorList}

**Selection Rationale:** ${data.selectionRationale}`;
  }

  // Generate cost breakdown
  generateCostBreakdown(data) {
    return `**Estimated Total Cost:** ${data.currency} ${data.estimatedCost.toLocaleString()}
**Currency:** ${data.currency}
**Cost Type:** ${data.biddingType === 'Competitive' ? 'Competitive Bid' : 'Sole Source'}

*Note: Final costs may vary based on vendor negotiations and final specifications.*`;
  }

  // Generate POP information
  generatePOPInfo(data) {
    return `**Start Date:** ${data.popStart}
**End Date:** ${data.popEnd}
**Duration:** ${this.calculateDuration(data.popStart, data.popEnd)}

*All deliverables must be completed within the specified period of performance.*`;
  }

  // Generate approval information
  generateApprovalInfo(data) {
    const approvals = Object.entries(data.approvals)
      .filter(([_, required]) => required)
      .map(([role, _]) => role)
      .join(', ');

    return `**Required Approvals:** ${approvals || 'TBD'}

**Approval Status:** Pending

*This agreement requires approval from the following stakeholders before proceeding with procurement.*`;
  }

  // Generate attachments information
  generateAttachmentsInfo(data) {
    if (!data.attachments || data.attachments.length === 0) {
      return 'No attachments available.';
    }

    const attachmentList = data.attachments.map((attachment, index) => 
      `${index + 1}. ${attachment.name} (${attachment.type})`
    ).join('\n');

    return `**Attachments:**
${attachmentList}

**SOW File:** ${data.sowFile ? 'Attached' : 'Not provided'}`;
  }

  // Generate policy compliance
  generatePolicyCompliance(data) {
    const compliance = data.policyCompliance;
    
    return `**Competitive Bidding:** ${compliance.competitiveBidding ? '✓ Required' : '✗ Not Required'}
**Minimum Vendors:** ${compliance.minVendors ? '✓ Met' : '✗ Not Met'} (${data.vendorCount}/${compliance.requiredVendors})
**Approval Threshold:** ${compliance.approvalThreshold}
**Policy Compliance:** ${compliance.overallCompliance ? '✓ Compliant' : '✗ Non-Compliant'}

**Notes:** ${compliance.notes || 'No additional compliance notes.'}`;
  }

  // Generate document summary
  generateDocumentSummary(data) {
    return {
      totalCost: data.estimatedCost,
      vendorCount: data.vendorCount,
      duration: this.calculateDuration(data.popStart, data.popEnd),
      complianceStatus: data.policyCompliance.overallCompliance ? 'Compliant' : 'Non-Compliant',
      readyForApproval: data.policyCompliance.overallCompliance && data.vendorCount >= 3
    };
  }

  // Helper methods
  formatVendors(vendors) {
    if (typeof vendors === 'string') {
      // Parse string format: "Vendor1, contact1, email1; Vendor2, contact2, email2"
      return vendors.split(';').map(vendor => {
        const parts = vendor.split(',').map(p => p.trim());
        return {
          name: parts[0] || 'Unknown',
          poc_name: parts[1] || 'N/A',
          email: parts[2] || 'N/A',
          address: parts[3] || 'N/A'
        };
      });
    }
    return Array.isArray(vendors) ? vendors : [];
  }

  formatApprovals(approvals) {
    const defaultApprovals = {
      PMO: true,
      EVP: false,
      Finance: false,
      Contracts: true,
      President: false
    };
    return { ...defaultApprovals, ...approvals };
  }

  formatAttachments(attachments) {
    if (Array.isArray(attachments)) {
      return attachments.map(att => ({
        name: att.name || 'Unknown File',
        type: att.type || 'Document',
        size: att.size || 'Unknown'
      }));
    }
    return [];
  }

  checkPolicyCompliance(flowData) {
    const cost = parseFloat(flowData.estimated_cost || flowData.budget_total || 0);
    const vendorCount = flowData.vendors?.length || 0;
    
    return {
      competitiveBidding: cost > 5000, // Over $5k requires competitive bidding
      minVendors: vendorCount >= 3,
      requiredVendors: 3,
      approvalThreshold: this.getApprovalThreshold(cost),
      overallCompliance: vendorCount >= 3 && (cost <= 5000 || flowData.bidding_type === 'Competitive'),
      notes: this.generateComplianceNotes(cost, vendorCount)
    };
  }

  getApprovalThreshold(cost) {
    if (cost > 500000) return 'President Level';
    if (cost > 250000) return 'EVP & Finance';
    if (cost > 5000) return 'PMO & Finance';
    return 'PMO Only';
  }

  generateComplianceNotes(cost, vendorCount) {
    const notes = [];
    
    if (cost > 5000 && vendorCount < 3) {
      notes.push('Competitive bidding required but insufficient vendors');
    }
    
    if (cost > 500000) {
      notes.push('President-level approval required');
    } else if (cost > 250000) {
      notes.push('EVP and Finance approval required');
    }
    
    return notes.join('; ') || 'All requirements met';
  }

  calculateDuration(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return `${diffDays} days`;
  }

  addMonths(date, months) {
    const result = new Date(date);
    result.setMonth(result.getMonth() + months);
    return result;
  }
}

// Export singleton instance
export const documentGenerator = new DocumentGenerator();
