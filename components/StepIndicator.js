// components/StepIndicator.js - Step indicator chip for chat interface
import { Check, Circle } from 'lucide-react';
import { getIntentLabel } from '../lib/procurement-intent.js';
import styles from './StepIndicator.module.css';

const StepIndicator = ({ currentStep, stepIndex, totalSteps }) => {
  const stepLabels = {
    'discover': 'Discover Needs',
    'specs': 'Define Specs', 
    'vendors': 'Find Vendors',
    'rfq': 'Draft RFQ',
    'quotes': 'Collect Quotes',
    'analyze': 'Compare & Analyze',
    'recommend': 'Recommend',
    'approve': 'Approve & PO',
    'track': 'Track Delivery'
  };

  const getStepIcon = () => {
    if (stepIndex === 0) {
      return <Circle size={12} className={styles.activeIcon} />;
    }
    return <Check size={12} className={styles.completedIcon} />;
  };

  return (
    <div className={styles.stepChip}>
      <div className={styles.stepIcon}>
        {getStepIcon()}
      </div>
      <span className={styles.stepLabel}>
        Step {stepIndex + 1}: {stepLabels[currentStep] || currentStep}
      </span>
    </div>
  );
};

export default StepIndicator;
