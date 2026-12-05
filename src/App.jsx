import React from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useApp } from './context/AppContext';
import GhostFibers from './components/GhostFibers';
import LiquidGlassFilter from './components/LiquidGlassFilter';
import Navbar from './components/Navbar';
import CheckoutModal from './components/CheckoutModal';
import ConfirmationModal from './components/ConfirmationModal';
import HomePage from './pages/HomePage';
import MenuPage from './pages/MenuPage';
import ReviewPage from './pages/ReviewPage';
import BugPage from './pages/BugPage';
import PoliciesPage from './pages/PoliciesPage';
import AdminPage from './pages/AdminPage';
import NotFoundPage from './pages/NotFoundPage';

class SafeBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

export default function App() {
  const { pathname } = useLocation();
  const { isBgPaused } = useApp();
  const isAdmin = pathname.startsWith('/admin');

  return (
    <>
      <SafeBoundary>
        <LiquidGlassFilter />
      </SafeBoundary>
      {!isAdmin && (
        <SafeBoundary>
          <GhostFibers
            glowColor="#ffc204"
            secondaryColor="#ffc610"
            speed={0.55}
            intensity={0.78}
            mouseInfluence={0.55}
            paused={isBgPaused}
          />
        </SafeBoundary>
      )}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <Navbar />
        <SafeBoundary
          fallback={
            <div className="wf-page-container" style={{ textAlign: 'center' }}>
              <button
                type="button"
                className="wf-btn-gold"
                onClick={() => window.location.reload()}
              >
                Reload Page
              </button>
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/review" element={<ReviewPage />} />
            <Route path="/policies" element={<PoliciesPage />} />
            <Route path="/report-a-bug" element={<BugPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </SafeBoundary>
        <CheckoutModal />
        <ConfirmationModal />
      </div>
    </>
  );
}
