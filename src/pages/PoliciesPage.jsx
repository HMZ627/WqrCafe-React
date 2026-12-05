import React from 'react';
import { motion } from 'framer-motion';
import PageFooter from '../components/PageFooter';

export default function PoliciesPage() {
  return (
    <div className="wf-page-container">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <h2 className="wf-section-title">
          Our <span>Policies</span>
        </h2>
        <p className="wf-section-sub">
          Transparency, customer privacy, and how we deliver your food fresh and warm.
        </p>
      </motion.div>

      <div className="wf-policies-grid">
        {/* Privacy Policy */}
        <section className="wf-card">
          <h3 className="wf-policy-heading">Privacy Policy</h3>
          <p className="wf-policy-text">
            At <strong>Waqar Foodies</strong>, protecting your personal information is a priority.
            Every detail you share with us—including your name, delivery address, phone number,
            order history, and payment screenshots—is kept strictly safe and confidential on our side.
          </p>
          <ul className="wf-policy-list">
            <li>
              <strong>No Selling or Third-Party Sharing:</strong> Client information is{' '}
              <strong>never sold, rented, traded, or leaked to any third-party setups</strong>,
              marketing agencies, or external data brokers.
            </li>
            <li>
              <strong>Purpose of Collection:</strong> Your contact details are used exclusively to
              verify payments, prepare and deliver your order accurately, and respond to reviews or
              bug reports you submit.
            </li>
            <li>
              <strong>Encrypted Transmission &amp; Restricted Access:</strong> Submissions are sent
              over encrypted HTTPS connections, validated on our servers, and accessed solely by
              authorized Waqar Foodies staff for order fulfillment.
            </li>
            <li>
              <strong>Optional Session Saving:</strong> If you check{' '}
              <em>&ldquo;Save order details for future orders&rdquo;</em>, your information is
              stored only inside your own browser&rsquo;s temporary session storage and is never
              shared externally.
            </li>
            <li>
              <strong>Retention &amp; Removal:</strong> Payment verification screenshots and order
              records are retained only as long as necessary for order confirmation and support. You
              may request correction or removal of your details at any time upon order contact.
            </li>
          </ul>
        </section>

        {/* Ordering Policy */}
        <section className="wf-card">
          <h3 className="wf-policy-heading">Ordering Policy</h3>
          <p className="wf-policy-text">
            Every burger and paratha roll is prepared fresh upon receiving your order so you get the
            best flavour and quality after sundown.
          </p>
          <ul className="wf-policy-list">
            <li>
              <strong>Location-Based Delivery Time:</strong> How soon an order reaches you{' '}
              <strong>depends directly on your location</strong>, distance from our kitchen, and
              current kitchen volume.
            </li>
            <li>
              <strong>Possible Environmental &amp; Route Delays:</strong> While we dispatch promptly,{' '}
              <strong>
                an order can occasionally be delayed due to environmental factors such as heavy
                traffic, pathway or road blockages, weather conditions, or any other unforeseen
                reason
              </strong>{' '}
              beyond our control.
            </li>
            <li>
              <strong>Fresh &amp; Warm Commitment:</strong> Despite external conditions, we always
              try our absolute best to ensure every order reaches our clients{' '}
              <strong>fresh and warm</strong>.
            </li>
            <li>
              <strong>Verification &amp; Accuracy:</strong> Please enter a valid phone number and
              complete delivery address. Online JazzCash orders require a clear payment screenshot
              before dispatch.
            </li>
            <li>
              <strong>Order Confirmation:</strong> Once placed, you will receive an Order ID
              (<code style={{ color: 'var(--wf-gold-bright)' }}>WFxxxxx</code>) and our team will
              confirm your order shortly.
            </li>
          </ul>
        </section>
      </div>

      <PageFooter />
    </div>
  );
}
