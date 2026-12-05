import React from 'react';
import { Link } from 'react-router-dom';

export default function PageFooter() {
  return (
    <footer className="wf-footer-wrap">
      <hr className="wf-footer-line" />
      <div className="wf-footer-inner">
        <Link to="/policies" className="wf-btn">
          Policies
        </Link>
      </div>
    </footer>
  );
}
