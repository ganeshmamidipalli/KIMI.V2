# KIMI Procurement Flow System

## Overview

The KIMI Procurement Flow System is a comprehensive solution that guides users through a 9-step procurement process, from initial needs discovery to final document generation. The system automatically detects procurement intent and provides a structured, step-by-step approach to sourcing and procurement.

## Features

### 🎯 Core Features

- **Intelligent Intent Detection**: Automatically detects procurement-related messages and switches to procurement mode
- **Personalized Greeting**: Time-based salutation with user name recognition
- **9-Step Procurement Flow**: Structured process from discovery to delivery tracking
- **Dynamic Form System**: Step-based forms with validation and auto-advancement
- **Document Generation**: Automated New Supplier Agreement creation
- **Policy Compliance**: Built-in policy checking and approver routing
- **File Upload Support**: Drag-and-drop file handling for quotes and SOW documents

### 🔄 Procurement Flow Steps

1. **Discover Needs** - Capture basic requirements and category
2. **Define Specs** - Detailed specifications, budget, and timeline
3. **Find Vendors** - Identify potential suppliers (minimum 3 for competitive bidding)
4. **Draft RFQ** - Create Request for Quotation with justification
5. **Collect Quotes** - Gather and organize vendor quotes
6. **Compare & Analyze** - Evaluate options and selection criteria
7. **Recommend** - Make final vendor recommendation
8. **Approve & PO** - Get required approvals and create purchase order
9. **Track Delivery** - Monitor delivery and completion

## Architecture

### Components

#### Core Components
- **SidebarStepper**: Enhanced sidebar with section switching (Chats | Procurement Flow)
- **ProcurementStepForm**: Dynamic step-based form with validation
- **StepIndicator**: Visual step progress indicator
- **DocumentPreview**: Document preview and download interface

#### Library Modules
- **procurementFlowManager**: Manages the 9-step flow state and validation
- **documentGenerator**: Generates New Supplier Agreement documents
- **procurement-intent**: Enhanced intent detection and step mapping

### Data Flow

```
User Message → Intent Detection → Flow Initialization → Step Forms → Validation → Document Generation → Preview/Download
```

## Implementation Details

### Sidebar Behavior

- **Default State**: Shows "Chats" section with personalized greeting
- **Procurement Mode**: Auto-switches to "Procurement Flow" when intent detected
- **Section Switching**: Users can manually switch between Chats and Procurement Flow
- **Back to Chats**: Quick return to chat list from procurement flow

### Form System

- **Dynamic Fields**: Each step shows only required fields for that step
- **Real-time Validation**: Inline validation with error messages
- **Auto-advancement**: Automatically moves to next step when current step is complete
- **File Upload**: Drag-and-drop support for PDF, DOC, DOCX, XLSX files
- **Progress Tracking**: Visual indicators for completed, current, and upcoming steps

### Document Generation

- **Template-based**: Uses structured template for New Supplier Agreement
- **Policy Compliance**: Automatically checks compliance requirements
- **Multi-format Export**: Supports PDF and DOCX download
- **Approval Routing**: Determines required approvers based on cost thresholds

## Policy Compliance

### Approval Thresholds

- **$0 - $5,000**: PMO approval only
- **$5,001 - $250,000**: PMO + Finance approval
- **$250,001 - $500,000**: PMO + Finance + EVP approval
- **$500,001+**: President-level approval required

### Competitive Bidding

- **Required**: For purchases over $5,000
- **Minimum Vendors**: 3 vendors required for competitive bidding
- **Sole Source**: Allowed with proper justification

## API Endpoints

### Document Generation
```
POST /api/generate-document
Body: { flowData, userData }
Response: { success, document, metadata }
```

## Usage Examples

### Starting a Procurement Request

1. User types: "I need to buy laptops for my team"
2. System detects procurement intent
3. Sidebar switches to "Procurement Flow"
4. Step indicator shows "Step 1: Discover Needs"
5. Form appears with required fields

### Completing a Step

1. User fills out required fields
2. System validates input in real-time
3. "Next" button becomes enabled when validation passes
4. User clicks "Next" to advance to next step
5. System auto-advances and shows next step form

### Document Generation

1. User completes all 9 steps
2. System generates New Supplier Agreement
3. Document preview modal opens
4. User can download PDF/DOCX or send to PMO/Contracts

## Configuration

### Environment Variables

```env
OPENAI_API_KEY=your_openai_key
PINECONE_API_KEY=your_pinecone_key
PINECONE_INDEX_NAME=kimibot
DB_USER=kimi
DB_HOST=localhost
DB_NAME=kimidb
DB_PASSWORD=kimi_password
DB_PORT=5432
```

### Customization

- **Step Configuration**: Modify step requirements in `procurementFlowManager.js`
- **Form Fields**: Update field configurations in `ProcurementStepForm.js`
- **Document Template**: Customize template in `documentGenerator.js`
- **Policy Rules**: Adjust thresholds in `documentGenerator.js`

## File Structure

```
components/
├── ProcurementStepForm.js          # Dynamic step-based forms
├── ProcurementStepForm.module.css  # Form styling
├── StepIndicator.js                # Step progress indicator
├── StepIndicator.module.css        # Indicator styling
├── DocumentPreview.js              # Document preview modal
├── DocumentPreview.module.css      # Preview styling
└── SidebarStepper.js              # Enhanced sidebar (updated)

lib/
├── procurementFlowManager.js       # Flow state management
├── documentGenerator.js            # Document generation
└── procurement-intent.js           # Intent detection (updated)

pages/
├── chat.js                        # Main chat page (updated)
└── api/
    └── generate-document.js        # Document generation API

styles/
└── GeminiChat.module.css          # Main chat styling (updated)
```

## Future Enhancements

### Planned Features
- **RAG Integration**: Enhanced policy lookup and vendor recommendations
- **File Processing**: OCR and text extraction from uploaded documents
- **Email Integration**: Direct sending to PMO/Contracts via email
- **Approval Workflow**: Digital approval tracking and notifications
- **Vendor Database**: Integration with vendor management system
- **Cost Analysis**: Advanced cost comparison and TCO calculations

### Technical Improvements
- **Real-time Collaboration**: Multi-user procurement sessions
- **Version Control**: Document versioning and change tracking
- **Audit Trail**: Complete activity logging and compliance reporting
- **Mobile Optimization**: Enhanced mobile experience
- **Offline Support**: Offline form completion and sync

## Troubleshooting

### Common Issues

1. **Form Not Advancing**: Check that all required fields are filled
2. **Document Not Generating**: Ensure all critical steps are completed
3. **File Upload Failing**: Check file size and format restrictions
4. **Policy Compliance Errors**: Verify vendor count and cost thresholds

### Debug Mode

Enable debug logging by setting `NODE_ENV=development` in your environment variables.

## Support

For technical support or feature requests, please contact the development team or create an issue in the project repository.
