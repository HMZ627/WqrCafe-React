import React from 'react';
import ReviewForm from '../components/ReviewForm';
import PageFooter from '../components/PageFooter';

export default function ReviewPage() {
  return (
    <div className="wf-page-container">
      <ReviewForm />
      <PageFooter />
    </div>
  );
}
