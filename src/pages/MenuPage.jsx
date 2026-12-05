import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MENU_ITEMS, useApp } from '../context/AppContext';
import OrderButton from '../components/OrderButton';
import PageFooter from '../components/PageFooter';

export default function MenuPage() {
  const { cartItems, addToCart, setIsCheckoutOpen } = useApp();
  const [toast, setToast] = useState('');

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  }

  return (
    <div className="wf-page-container">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <h2 className="wf-section-title">
          Our <span>Signature</span> Menu
        </h2>
        <p className="wf-section-sub">Handcrafted fresh after sundown. Choose your cravings below.</p>
      </motion.div>

      {toast && (
        <div
          className="wf-alert-ok"
          style={{ maxWidth: '420px', margin: '0 auto 1.4rem auto', textAlign: 'center' }}
        >
          {toast}
        </div>
      )}

      <div className="wf-menu-grid">
        {Object.values(MENU_ITEMS).map((item, idx) => (
          <div key={item.id} className="wf-card wf-menu-card-flex">
            <motion.div
              className="wf-menu-motion-inner"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Section 1: Picture */}
              <div className="wf-menu-sec-media">
                <img
                  src={item.image}
                  alt={item.name}
                  className="wf-menu-img"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextSibling.style.display = 'flex';
                  }}
                />
                <div className="wf-menu-placeholder" style={{ display: 'none' }}>
                  {item.name}
                </div>
              </div>

              {/* Section 2: Item Name & Price */}
              <div className="wf-menu-sec-header">
                <div className="wf-menu-item-name">{item.name}</div>
                <div className="wf-menu-price-pill">{item.price}/- PKR</div>
              </div>

              {/* Section 3: Description (grows cleanly to keep buttons flush at bottom) */}
              <div className="wf-menu-sec-desc">
                <p className="wf-menu-desc-text">{item.desc}</p>
              </div>

              {/* Section 4: Fixed-Height Concentric Buttons */}
              <div className="wf-menu-sec-actions">
                <OrderButton
                  onClick={() => {
                    const alreadyInCart = cartItems.some((c) => c.id === item.id);
                    if (!alreadyInCart) addToCart(item.id, 1);
                    setIsCheckoutOpen(true);
                  }}
                >
                  Order now
                </OrderButton>
                <button
                  type="button"
                  className="wf-btn"
                  onClick={() => {
                    addToCart(item.id, 1);
                    showToast(`Added ${item.name} to your cart.`);
                  }}
                >
                  Add to cart
                </button>
              </div>
            </motion.div>
          </div>
        ))}
      </div>

      <PageFooter />
    </div>
  );
}
