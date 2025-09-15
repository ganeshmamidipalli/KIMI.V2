// Test page to verify the ProcurementForm component works
import ProcurementForm from '../components/ProcurementForm';

const TestFormPage = () => {
  const handleSubmit = (formData) => {
    console.log('Form submitted:', formData);
    alert('Form submitted successfully!');
  };

  const handleCancel = () => {
    console.log('Form cancelled');
    alert('Form cancelled');
  };

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Test Procurement Form</h1>
      <p>This page tests the ProcurementForm component directly.</p>
      
      <ProcurementForm
        missingFields={['project_name', 'project_lead', 'budget', 'product_urgency', 'time_of_delivery']}
        category="camera"
        initialData={{}}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
      />
    </div>
  );
};

export default TestFormPage;
