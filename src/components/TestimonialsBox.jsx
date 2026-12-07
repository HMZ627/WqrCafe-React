import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';

export default function TestimonialsBox() {
  const { reviews } = useApp();
  const activeIdxRef = useRef(0);
  const cardRefs = useRef([]);
  const timerRef = useRef(null);
  const pauseTimerRef = useRef(null);
  const wheelLockRef = useRef(false);
  const touchStartYRef = useRef(null);
  const touchHandledRef = useRef(false);

  function applyCardTransforms() {
    const n = reviews.length;
    if (n === 0) return;
    const current = activeIdxRef.current;

    cardRefs.current.forEach((el, idx) => {
      if (!el) return;
      let diff = idx - current;
      if (diff > Math.floor(n / 2)) diff -= n;
      if (diff < -Math.floor(n / 2)) diff += n;

      if (diff === 0) {
        el.style.transform = 'translate3d(-50%, -50%, 0) scale(1) rotateX(0deg)';
        el.style.opacity = '1';
        el.style.zIndex = '5';
        el.style.pointerEvents = 'auto';
      } else if (diff === -1) {
        el.style.transform = 'translate3d(-50%, -138%, 0) scale(0.86) rotateX(16deg)';
        el.style.opacity = '0.38';
        el.style.zIndex = '3';
        el.style.pointerEvents = 'auto';
      } else if (diff === 1) {
        el.style.transform = 'translate3d(-50%, 38%, 0) scale(0.86) rotateX(-16deg)';
        el.style.opacity = '0.38';
        el.style.zIndex = '3';
        el.style.pointerEvents = 'auto';
      } else if (diff === -2) {
        el.style.transform = 'translate3d(-50%, -215%, 0) scale(0.74) rotateX(24deg)';
        el.style.opacity = '0.12';
        el.style.zIndex = '1';
        el.style.pointerEvents = 'auto';
      } else if (diff === 2) {
        el.style.transform = 'translate3d(-50%, 115%, 0) scale(0.74) rotateX(-24deg)';
        el.style.opacity = '0.12';
        el.style.zIndex = '1';
        el.style.pointerEvents = 'auto';
      } else {
        el.style.transform = 'translate3d(-50%, 260%, 0) scale(0.6)';
        el.style.opacity = '0';
        el.style.zIndex = '0';
        el.style.pointerEvents = 'none';
      }
    });
  }

  function startAuto() {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      activeIdxRef.current = (activeIdxRef.current + 1) % reviews.length;
      requestAnimationFrame(applyCardTransforms);
    }, 3400);
  }

  function pauseAndResumeAuto(delay = 5500) {
    clearInterval(timerRef.current);
    clearTimeout(pauseTimerRef.current);
    pauseTimerRef.current = setTimeout(() => {
      startAuto();
    }, delay);
  }

  useEffect(() => {
    activeIdxRef.current = 0;
    requestAnimationFrame(applyCardTransforms);
    startAuto();
    return () => {
      clearInterval(timerRef.current);
      clearTimeout(pauseTimerRef.current);
    };
  }, [reviews]);

  function step(dir) {
    activeIdxRef.current = (activeIdxRef.current + dir + reviews.length) % reviews.length;
    requestAnimationFrame(applyCardTransforms);
    pauseAndResumeAuto();
  }

  return (
    <div
      id="wf-testi-box"
      className="wf-glass"
      onWheel={(e) => {
        e.stopPropagation();
        if (Math.abs(e.deltaY) < 6 || wheelLockRef.current) return;
        wheelLockRef.current = true;
        step(e.deltaY > 0 ? 1 : -1);
        setTimeout(() => {
          wheelLockRef.current = false;
        }, 320);
      }}
      onTouchStart={(e) => {
        e.stopPropagation();
        touchStartYRef.current = e.touches[0].clientY;
        touchHandledRef.current = false;
      }}
      onTouchMove={(e) => {
        e.stopPropagation();
        if (touchStartYRef.current === null) return;
        const diff = touchStartYRef.current - e.touches[0].clientY;
        if (!touchHandledRef.current && Math.abs(diff) > 20) {
          touchHandledRef.current = true;
          step(diff > 0 ? 1 : -1);
        }
      }}
      style={{
        position: 'relative',
        height: '380px',
        maxWidth: '740px',
        margin: '0 auto',
        padding: 0,
        overflow: 'hidden',
        borderRadius: '30px',
        userSelect: 'none',
        cursor: 'ns-resize',
        touchAction: 'none',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          perspective: '900px',
          WebkitMaskImage:
            'linear-gradient(180deg, transparent 0%, #000 16%, #000 84%, transparent 100%)',
          maskImage:
            'linear-gradient(180deg, transparent 0%, #000 16%, #000 84%, transparent 100%)',
        }}
      >
        {reviews.map((rev, idx) => (
          <div
            key={`${rev.name}-${idx}`}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            onClick={() => {
              activeIdxRef.current = idx;
              requestAnimationFrame(applyCardTransforms);
              pauseAndResumeAuto(6000);
            }}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: '86%',
              maxWidth: '580px',
              padding: '1.35rem 1.65rem',
              borderRadius: '18px',
              background: 'rgba(22, 22, 26, 0.94)',
              border: '1px solid rgba(255, 246, 220, 0.14)',
              boxShadow: '0 18px 42px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,246,220,0.14)',
              transition: 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.6s ease',
              willChange: 'transform, opacity',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                color: '#F5EFE6',
                fontSize: '1rem',
                lineHeight: 1.55,
                fontStyle: 'italic',
                marginBottom: '0.7rem',
              }}
            >
              “{rev.text}”
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                color: '#F0CA5A',
                fontWeight: 700,
              }}
            >
              <span>— {rev.name}</span>
              <span style={{ display: 'inline-flex', gap: '3px' }}>
                {Array.from({ length: rev.stars || 5 }).map((_, sIdx) => (
                  <svg key={sIdx} width="14" height="14" viewBox="0 0 24 24" fill="#F0CA5A">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                ))}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
