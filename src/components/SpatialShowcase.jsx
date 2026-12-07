import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import TestimonialsBox from './TestimonialsBox';
import ReviewForm from './ReviewForm';
import OrderButton from './OrderButton';
import PageFooter from './PageFooter';

const ROOMS = [
  { camCol: 0, camRow: 0, hudCol: 0, hudRow: 0, title: 'Quote', dir: 'Next ↓' },
  { camCol: 0, camRow: 1, hudCol: 0, hudRow: 1, title: 'Craft', dir: '↓  |  Next →' },
  { camCol: 1, camRow: 1, hudCol: 1, hudRow: 1, title: 'Signature', dir: 'Next ↓' },
  { camCol: 1, camRow: 2, hudCol: 1, hudRow: 2, title: 'Testimonials', dir: 'Next ↓' },
  { camCol: 1, camRow: 2, hudCol: 0, hudRow: 2, title: 'Review', dir: 'Back ↑' },
];

const VIDEO_SECTIONS = [
  {
    startPct: 0.0,
    endPct: 0.145,
    source: 'Sunlit Golden Wheat Fields',
    sub: 'Toasted Sesame Brioche Bun',
    body: 'Harvested from golden wheat fields and baked pillowy-soft with toasted sesame seeds, splitting open in warm millstone mist.',
    bg: 'radial-gradient(circle at 50% 48%, rgba(79, 56, 20, 0.92) 0%, rgba(20, 17, 12, 0.95) 65%, rgba(11, 10, 8, 1) 100%)',
  },
  {
    startPct: 0.205,
    endPct: 0.275,
    source: 'Morning Dew Vegetable Farms',
    sub: 'Crisp Lettuce, Vine Tomatoes & Red Onions',
    body: 'Dew-fresh emerald lettuce, sun-ripened tomato slices, and sharp purple onion rings cascading straight from fertile garden soil.',
    bg: 'radial-gradient(circle at 50% 48%, rgba(21, 61, 35, 0.92) 0%, rgba(13, 21, 16, 0.95) 65%, rgba(10, 12, 11, 1) 100%)',
  },
  {
    startPct: 0.335,
    endPct: 0.465,
    source: 'Lush Green Dairy Pastures',
    sub: 'Creamy Double Cheddar & Crisp Pickles',
    body: 'Wholesome pasture milk churned into two rich, velvety cheddar slices, layered generously over tangy dill pickles and greens.',
    bg: 'radial-gradient(circle at 50% 48%, rgba(46, 63, 25, 0.92) 0%, rgba(19, 21, 14, 0.95) 65%, rgba(11, 12, 9, 1) 100%)',
  },
  {
    startPct: 0.525,
    endPct: 0.665,
    source: 'Twilight Wood-Fired Grill',
    sub: 'Double Charcoal-Seared Beef Patties',
    body: 'Two thick, hand-pressed beef patties seared at dusk over roaring hardwood flames—locking in smoky char and sizzling juices.',
    bg: 'radial-gradient(circle at 50% 48%, rgba(82, 26, 14, 0.92) 0%, rgba(22, 13, 12, 0.95) 65%, rgba(12, 9, 9, 1) 100%)',
  },
  {
    startPct: 0.735,
    endPct: 0.985,
    source: 'Waqar Foodies — After Darkness',
    sub: 'The Signature Double Tower Burger',
    body: 'Crowned with crushed peppercorns, signature house burger sauce, and warm golden bokeh—crafted to come alive after darkness.',
    bg: 'radial-gradient(circle at 50% 48%, rgba(54, 36, 11, 0.92) 0%, rgba(17, 15, 12, 0.95) 65%, rgba(10, 10, 9, 1) 100%)',
  },
];

// Defined outside component so object identity never changes across renders
const BASE_SECTION_STYLE = {
  position: 'fixed',
  top: 0,
  left: 0,
  width: '100vw',
  height: '100dvh',
  transition: 'transform 0.85s cubic-bezier(0.65, 0, 0.35, 1), opacity 0.72s ease',
  willChange: 'transform, opacity',
  background: 'transparent',
};

const CRAFT_SECTION_STYLE = {
  ...BASE_SECTION_STYLE,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  background: '#0B0A08',
};

export default function SpatialShowcase({ revealed }) {
  const navigate = useNavigate();
  const appCtx = useApp() || {};
  const setBgPausedSafe = (val) => {
    if (typeof appCtx.setIsBgPaused === 'function') {
      appCtx.setIsBgPaused(val);
    }
  };

  const activeRoomRef = useRef(0);
  const prevRoomRef = useRef(0);
  const videoStepRef = useRef(0);
  const isBusyRef = useRef(false);

  const roomRefs = useRef([]);
  const quoteInnerRef = useRef(null);
  const bgLayerRefs = useRef([]);
  const dotRefs = useRef([]);
  const hudNodeRefs = useRef([]);
  const hudTitleRef = useRef(null);
  const hudDirRef = useRef(null);

  const leftCardInnerRef = useRef(null);
  const rightCardInnerRef = useRef(null);
  const sourceElRef = useRef(null);
  const subElRef = useRef(null);
  const bodyElRef = useRef(null);

  const busyTimerRef = useRef(null);
  const hideTimerRef = useRef(null);
  const slideBgTimerRef = useRef(null);
  const stepTextTimerRef = useRef(null);
  const videoRef = useRef(null);
  const videoPrimedRef = useRef(false);
  const animFrameRef = useRef(null);
  const playTokenRef = useRef(0);
  const seekFallbackRef = useRef(null);

  const touchStartYRef = useRef(null);
  const touchTriggeredRef = useRef(false);

  useEffect(() => {
    if (quoteInnerRef.current) {
      quoteInnerRef.current.style.opacity = revealed ? '1' : '0';
      quoteInnerRef.current.style.transform = revealed
        ? 'translate3d(0, 0, 0)'
        : 'translate3d(0, 18px, 0)';
    }
  }, [revealed]);

  useEffect(() => {
    return () => setBgPausedSafe(false);
  }, []);

  function applyRoomTransforms(instant = false) {
    const active = activeRoomRef.current;
    const prev = prevRoomRef.current;
    const target = ROOMS[active];

    roomRefs.current.forEach((el, idx) => {
      if (!el) return;
      const r = ROOMS[idx];
      const dx = (r.camCol - target.camCol) * 100;
      const dy = (r.camRow - target.camRow) * 100;

      if (instant) el.style.transition = 'none';

      if (idx === 3) {
        const inBg = active === 4;
        const visible = active === 3 || active === 4 || prev === 3;
        el.style.transform = `translate3d(${dx}vw, ${dy}dvh, 0) scale(${inBg ? 0.86 : 1})`;
        el.style.opacity = inBg ? '0.28' : '1';
        el.style.visibility = visible ? 'visible' : 'hidden';
        el.style.pointerEvents = active === 3 ? 'auto' : 'none';
        el.style.zIndex = inBg ? '11' : active === 3 ? '12' : '10';
      } else if (idx === 4) {
        const isAct = active === 4;
        const visible = isAct || prev === 4;
        el.style.transform = `translate3d(${dx}vw, ${dy}dvh, 0) scale(${isAct ? 1 : 1.14})`;
        el.style.opacity = isAct ? '1' : '0';
        el.style.visibility = visible ? 'visible' : 'hidden';
        el.style.pointerEvents = isAct ? 'auto' : 'none';
        el.style.zIndex = '14';
      } else {
        const visible = idx === active || idx === prev;
        el.style.transform = `translate3d(${dx}vw, ${dy}dvh, 0)`;
        el.style.opacity = '1';
        el.style.visibility = visible ? 'visible' : 'hidden';
        el.style.pointerEvents = idx === active ? 'auto' : 'none';
        el.style.zIndex = idx === active ? '12' : '10';
      }

      if (instant) {
        void el.offsetWidth;
        el.style.transition = '';
      }
    });

    hudNodeRefs.current.forEach((node, idx) => {
      if (!node) return;
      node.classList.toggle('active', idx === active);
    });
    if (hudTitleRef.current) hudTitleRef.current.textContent = target.title;
    if (hudDirRef.current) hudDirRef.current.textContent = target.dir;
  }

  function applyVideoStepUI(stepIdx, instant = false) {
    const s = VIDEO_SECTIONS[stepIdx];

    bgLayerRefs.current.forEach((layer, i) => {
      if (!layer) return;
      layer.style.opacity = i === stepIdx ? '1' : '0';
    });

    dotRefs.current.forEach((dot, i) => {
      if (!dot) return;
      dot.style.transform = i === stepIdx ? 'scaleY(1)' : 'scaleY(0.32)';
      dot.style.opacity = i === stepIdx ? '1' : '0.32';
    });

    clearTimeout(stepTextTimerRef.current);

    if (instant) {
      if (sourceElRef.current) sourceElRef.current.textContent = s.source;
      if (subElRef.current) subElRef.current.textContent = s.sub;
      if (bodyElRef.current) bodyElRef.current.textContent = s.body;
      return;
    }

    if (leftCardInnerRef.current) {
      leftCardInnerRef.current.style.opacity = '0';
      leftCardInnerRef.current.style.transform = 'translate3d(0, 10px, 0)';
    }
    if (rightCardInnerRef.current) {
      rightCardInnerRef.current.style.opacity = '0';
      rightCardInnerRef.current.style.transform = 'translate3d(0, 10px, 0)';
    }

    stepTextTimerRef.current = setTimeout(() => {
      if (sourceElRef.current) sourceElRef.current.textContent = s.source;
      if (subElRef.current) subElRef.current.textContent = s.sub;
      if (bodyElRef.current) bodyElRef.current.textContent = s.body;
      if (leftCardInnerRef.current) {
        leftCardInnerRef.current.style.opacity = '1';
        leftCardInnerRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
      if (rightCardInnerRef.current) {
        rightCardInnerRef.current.style.opacity = '1';
        rightCardInnerRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
    }, 150);
  }

  function setBusyFor(ms) {
    clearTimeout(busyTimerRef.current);
    isBusyRef.current = true;
    busyTimerRef.current = setTimeout(() => {
      isBusyRef.current = false;
    }, ms);
  }

  function primeVideo() {
    const vid = videoRef.current;
    if (!vid || videoPrimedRef.current) return;
    videoPrimedRef.current = true;
    vid.muted = true;
    const p = vid.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (activeRoomRef.current !== 1) {
          vid.pause();
          vid.currentTime = 0;
        }
      }).catch(() => {
        videoPrimedRef.current = false;
      });
    }
  }

  function playPartSmoothly(stepIdx) {
    const token = ++playTokenRef.current;
    cancelAnimationFrame(animFrameRef.current);
    clearTimeout(seekFallbackRef.current);

    const vid = videoRef.current;
    if (!vid) return;

    const runAfterMeta = () => {
      if (token !== playTokenRef.current) return;
      const duration = vid.duration;
      if (!duration || Number.isNaN(duration)) return;

      const s = VIDEO_SECTIONS[stepIdx];
      const startTime = Math.max(0, s.startPct * duration);
      const endTime = Math.min(duration - 0.04, s.endPct * duration);
      const curNow = vid.currentTime;

      const alreadyBeforeTarget =
        curNow >= Math.max(0, startTime - 1.0) && curNow < endTime - 0.05;

      const beginMonitor = () => {
        if (token !== playTokenRef.current) return;
        vid.muted = true;
        vid.playbackRate = 0.88;
        let slowedDown = false;
        const playFrom = vid.currentTime;
        const span = Math.max(0.15, endTime - playFrom);

        vid.play().catch(() => {});

        function monitor() {
          if (token !== playTokenRef.current) return;
          if (vid.seeking) {
            animFrameRef.current = requestAnimationFrame(monitor);
            return;
          }

          const cur = vid.currentTime;
          const progress = Math.max(0, Math.min(1, (cur - playFrom) / span));

          if (!slowedDown && progress >= 0.65) {
            slowedDown = true;
            vid.playbackRate = 0.55;
          }

          if (cur >= endTime - 0.02 || progress >= 0.99 || vid.ended) {
            vid.pause();
            vid.playbackRate = 0.88;
            return;
          }

          animFrameRef.current = requestAnimationFrame(monitor);
        }

        animFrameRef.current = requestAnimationFrame(monitor);
      };

      if (alreadyBeforeTarget && !vid.seeking) {
        beginMonitor();
      } else {
        vid.pause();
        let started = false;
        const onSeeked = () => {
          if (started || token !== playTokenRef.current) return;
          if (vid.seeking) return;
          started = true;
          vid.removeEventListener('seeked', onSeeked);
          clearTimeout(seekFallbackRef.current);
          beginMonitor();
        };

        vid.addEventListener('seeked', onSeeked);
        vid.currentTime = startTime;
        seekFallbackRef.current = setTimeout(() => {
          if (!started && token === playTokenRef.current && !vid.seeking) {
            onSeeked();
          }
        }, 900);
      }
    };

    if (vid.readyState >= 1 && vid.duration) {
      runAfterMeta();
    } else {
      vid.load();
      vid.play().catch(() => {});
      vid.addEventListener('loadedmetadata', runAfterMeta, { once: true });
    }
  }

  function goToVideoStep(nextIdx) {
    if (nextIdx < 0 || nextIdx >= VIDEO_SECTIONS.length || nextIdx === videoStepRef.current) return;
    setBusyFor(260);
    videoStepRef.current = nextIdx;
    requestAnimationFrame(() => applyVideoStepUI(nextIdx, false));
    playPartSmoothly(nextIdx);
  }

  function goToRoom(nextRoom) {
    if (nextRoom < 0 || nextRoom >= ROOMS.length || nextRoom === activeRoomRef.current) return;
    const prev = activeRoomRef.current;
    prevRoomRef.current = prev;
    activeRoomRef.current = nextRoom;

    clearTimeout(hideTimerRef.current);
    clearTimeout(slideBgTimerRef.current);
    setBgPausedSafe(true);

    requestAnimationFrame(() => applyRoomTransforms(false));

    hideTimerRef.current = setTimeout(() => {
      prevRoomRef.current = activeRoomRef.current;
      requestAnimationFrame(() => applyRoomTransforms(true));
    }, 920);

    if (nextRoom === 1) {
      setBusyFor(700);
      const targetStep = prev === 0 ? 0 : videoStepRef.current;
      videoStepRef.current = targetStep;
      requestAnimationFrame(() => applyVideoStepUI(targetStep, true));
      setTimeout(() => {
        if (activeRoomRef.current === 1) playPartSmoothly(targetStep);
      }, 320);
    } else {
      setBusyFor(850);
      ++playTokenRef.current;
      cancelAnimationFrame(animFrameRef.current);
      clearTimeout(seekFallbackRef.current);
      videoRef.current?.pause();
      slideBgTimerRef.current = setTimeout(() => {
        if (activeRoomRef.current !== 1) setBgPausedSafe(false);
      }, 900);
    }
  }

  function handleScrollDirection(dir, target) {
    if (isBusyRef.current) return;
    const room = activeRoomRef.current;

    if (room === 0) {
      if (dir > 0) goToRoom(1);
    } else if (room === 1) {
      if (dir > 0) {
        if (videoStepRef.current < VIDEO_SECTIONS.length - 1) goToVideoStep(videoStepRef.current + 1);
        else goToRoom(2);
      } else {
        if (videoStepRef.current > 0) goToVideoStep(videoStepRef.current - 1);
        else goToRoom(0);
      }
    } else if (room === 2) {
      if (dir > 0) goToRoom(3);
      else goToRoom(1);
    } else if (room === 3) {
      const testiEl = document.getElementById('wf-testi-box');
      if (testiEl && testiEl.contains(target)) return;
      if (dir > 0) goToRoom(4);
      else goToRoom(2);
    } else if (room === 4) {
      const panel = roomRefs.current[4];
      if (dir < 0 && (!panel || panel.scrollTop <= 4)) {
        goToRoom(3);
      }
    }
  }

  useEffect(() => {
    applyRoomTransforms(true);
    applyVideoStepUI(0, true);
    videoRef.current?.load();
    primeVideo();

    const isInteractive = (target) =>
      Boolean(
        window.location.pathname !== '/' ||
          document.querySelector('.wf-modal-backdrop') ||
          document.querySelector('.wf-bag-popover') ||
          target?.closest?.('textarea, input, button, a, .wf-navbar')
      );

    const canInternalScroll = (deltaY) => {
      const room = activeRoomRef.current;
      if (room < 2) return false;
      const panel = roomRefs.current[room];
      if (!panel) return false;
      const canDown = panel.scrollTop + panel.clientHeight < panel.scrollHeight - 4;
      const canUp = panel.scrollTop > 4;
      return (deltaY > 0 && canDown) || (deltaY < 0 && canUp);
    };

    const onWheel = (e) => {
      primeVideo();
      if (isInteractive(e.target) || Math.abs(e.deltaY) < 4) return;
      if (canInternalScroll(e.deltaY)) return;
      e.preventDefault();
      handleScrollDirection(e.deltaY > 0 ? 1 : -1, e.target);
    };

    const onTouchStart = (e) => {
      primeVideo();
      if (isInteractive(e.target) || e.touches.length !== 1) return;
      touchStartYRef.current = e.touches[0].clientY;
      touchTriggeredRef.current = false;
    };

    const onTouchMove = (e) => {
      if (isInteractive(e.target)) return;
      if (isBusyRef.current) {
        e.preventDefault();
        return;
      }
      if (touchStartYRef.current === null || e.touches.length !== 1) return;
      const diff = touchStartYRef.current - e.touches[0].clientY;
      if (Math.abs(diff) < 10) return;

      if (canInternalScroll(diff)) return;

      e.preventDefault();
      if (!touchTriggeredRef.current && Math.abs(diff) >= 24) {
        touchTriggeredRef.current = true;
        handleScrollDirection(diff > 0 ? 1 : -1, e.target);
      }
    };

    const onTouchEnd = () => {
      touchStartYRef.current = null;
      touchTriggeredRef.current = false;
    };

    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true, capture: true });

    return () => {
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('touchstart', onTouchStart, { capture: true });
      window.removeEventListener('touchmove', onTouchMove, { capture: true });
      window.removeEventListener('touchend', onTouchEnd, { capture: true });
      cancelAnimationFrame(animFrameRef.current);
      clearTimeout(busyTimerRef.current);
      clearTimeout(hideTimerRef.current);
      clearTimeout(slideBgTimerRef.current);
      clearTimeout(stepTextTimerRef.current);
      clearTimeout(seekFallbackRef.current);
    };
  }, []);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2, overflow: 'hidden', background: 'transparent' }}>
      {/* Room (0, 0): Sleek Curvy Quote */}
      <section
        ref={(el) => {
          roomRefs.current[0] = el;
        }}
        className="wf-room-section"
        style={BASE_SECTION_STYLE}
      >
        <div className="wf-room-inner" style={{ textAlign: 'center', maxWidth: '960px' }}>
          <blockquote
            className="wf-glass"
            style={{
              margin: 0,
              padding: '2.2rem 2rem 1.8rem 2rem',
              borderRadius: '30px',
            }}
          >
            <div
              ref={quoteInnerRef}
              style={{
                opacity: revealed ? 1 : 0,
                transform: revealed ? 'translate3d(0, 0, 0)' : 'translate3d(0, 18px, 0)',
                transition: 'opacity 0.65s ease, transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)',
                willChange: 'transform, opacity',
              }}
            >
              <span
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontStyle: 'italic',
                  fontSize: 'clamp(3rem, 5.5vw, 5rem)',
                  color: 'rgba(255,246,220,0.55)',
                  display: 'block',
                  textAlign: 'left',
                  lineHeight: 0.45,
                  marginBottom: '0.7rem',
                }}
              >
                “
              </span>
              <h1 style={{ margin: 0, lineHeight: 1.25, fontWeight: 400 }}>
                <span
                  style={{
                    fontFamily: "'Great Vibes', cursive",
                    fontSize: 'clamp(3.1rem, 7.2vw, 6.2rem)',
                    color: '#F0CA5A',
                    paddingRight: '6px',
                  }}
                >
                  Flavour
                </span>
                <span
                  style={{
                    fontFamily: "'Cormorant Garamond', serif",
                    fontSize: 'clamp(1.2rem, 2.5vw, 2.1rem)',
                    fontStyle: 'italic',
                    fontWeight: 300,
                    color: '#F5EFE6',
                  }}
                >
                  , that comes{' '}
                </span>
                <span
                  style={{
                    fontFamily: "'Parisienne', cursive",
                    fontSize: 'clamp(2.2rem, 4.6vw, 3.8rem)',
                    color: '#FFFFFF',
                  }}
                >
                  Alive{' '}
                </span>
                <span
                  style={{
                    fontFamily: "'Cormorant Garamond', serif",
                    fontSize: 'clamp(1.2rem, 2.5vw, 2.1rem)',
                    fontStyle: 'italic',
                    fontWeight: 300,
                    color: '#F5EFE6',
                  }}
                >
                  After{' '}
                </span>
                <span
                  style={{
                    fontFamily: "'Great Vibes', cursive",
                    fontSize: 'clamp(3rem, 7vw, 6rem)',
                    background: 'linear-gradient(180deg, #FFF8E6 0%, #F0CA5A 58%, #C99A27 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    padding: '0 6px',
                  }}
                >
                  Darkness
                </span>
              </h1>
              <span
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontStyle: 'italic',
                  fontSize: 'clamp(3rem, 5.5vw, 5rem)',
                  color: 'rgba(255,246,220,0.55)',
                  display: 'block',
                  textAlign: 'right',
                  lineHeight: 0.45,
                  marginTop: '0.7rem',
                }}
              >
                ”
              </span>
              <div
                style={{
                  marginTop: '1.1rem',
                  fontFamily: "'Cormorant Garamond', serif",
                  fontStyle: 'italic',
                  letterSpacing: '3.5px',
                  textTransform: 'uppercase',
                  color: '#F0CA5A',
                  fontWeight: 600,
                }}
              >
                — Waqar Foodies
              </div>
            </div>
          </blockquote>
          <div style={{ marginTop: '1.4rem', color: 'rgba(245,239,230,0.55)', letterSpacing: '2px' }}>
            ↓
          </div>
        </div>
      </section>

      {/* Room (0, 1): Burger Prep Full-Screen Showcase */}
      <section
        ref={(el) => {
          roomRefs.current[1] = el;
        }}
        style={CRAFT_SECTION_STYLE}
      >
        {VIDEO_SECTIONS.map((s, idx) => (
          <div
            key={s.source}
            ref={(el) => {
              bgLayerRefs.current[idx] = el;
            }}
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: s.bg,
              opacity: idx === 0 ? 1 : 0,
              transition: 'opacity 0.9s cubic-bezier(0.22, 1, 0.36, 1)',
              willChange: 'opacity',
              pointerEvents: 'none',
            }}
          />
        ))}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        >
          <video
            ref={videoRef}
            src="/static/burger_prep.mp4"
            autoPlay
            muted
            playsInline
            preload="auto"
            onPlaying={() => {
              const v = videoRef.current;
              if (v && activeRoomRef.current !== 1) {
                v.pause();
                v.currentTime = 0;
              }
            }}
            style={{
              height: 'min(82dvh, 88vw)',
              width: 'auto',
              maxWidth: '100vw',
              objectFit: 'contain',
              WebkitMaskImage:
                'radial-gradient(ellipse 54% 68% at 50% 50%, #000 54%, rgba(0,0,0,0.45) 78%, transparent 100%)',
              maskImage:
                'radial-gradient(ellipse 54% 68% at 50% 50%, #000 54%, rgba(0,0,0,0.45) 78%, transparent 100%)',
            }}
          />
        </div>

        <div className="wf-craft-grid">
          <div className="wf-glass wf-craft-side-card" style={{ borderRadius: '24px' }}>
            <div ref={leftCardInnerRef} className="wf-craft-card-anim">
              <div
                ref={sourceElRef}
                style={{
                  fontSize: '0.76rem',
                  letterSpacing: '2.2px',
                  textTransform: 'uppercase',
                  color: '#F0CA5A',
                  marginBottom: '0.45rem',
                  fontWeight: 600,
                }}
              >
                {VIDEO_SECTIONS[0].source}
              </div>
              <h2
                ref={subElRef}
                style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: 'clamp(1.25rem, 2.8vw, 2.6rem)',
                  margin: 0,
                  color: '#F5EFE6',
                  lineHeight: 1.18,
                }}
              >
                {VIDEO_SECTIONS[0].sub}
              </h2>
            </div>
          </div>

          <div className="wf-craft-spacer" style={{ minHeight: '220px' }} />

          <div
            className="wf-glass wf-craft-side-card"
            style={{ textAlign: 'right', borderRadius: '24px' }}
          >
            <div ref={rightCardInnerRef} className="wf-craft-card-anim">
              <p
                ref={bodyElRef}
                style={{
                  color: '#F5EFE6',
                  fontSize: 'clamp(0.86rem, 1.25vw, 1.12rem)',
                  lineHeight: 1.6,
                  margin: 0,
                }}
              >
                {VIDEO_SECTIONS[0].body}
              </p>
            </div>
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            right: '14px',
            top: '54%',
            transform: 'translate3d(0, -50%, 0)',
            zIndex: 6,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {VIDEO_SECTIONS.map((_, idx) => (
            <div
              key={idx}
              ref={(el) => {
                dotRefs.current[idx] = el;
              }}
              onClick={() => !isBusyRef.current && goToVideoStep(idx)}
              style={{
                width: '8px',
                height: '24px',
                borderRadius: '999px',
                background: '#D4AF37',
                cursor: 'pointer',
                transformOrigin: 'center center',
                transform: idx === 0 ? 'scaleY(1)' : 'scaleY(0.32)',
                opacity: idx === 0 ? 1 : 0.32,
                transition: 'transform 0.3s ease, opacity 0.3s ease',
              }}
            />
          ))}
        </div>
      </section>

      {/* Room (1, 1): Signatures Spotlight */}
      <section
        ref={(el) => {
          roomRefs.current[2] = el;
        }}
        className="wf-room-section"
        style={BASE_SECTION_STYLE}
      >
        <div className="wf-room-inner" style={{ maxWidth: '820px', textAlign: 'center' }}>
          <h2 className="wf-section-title">
            Crafted For <span>Tonight</span>
          </h2>
          <p className="wf-section-sub" style={{ lineHeight: 1.6 }}>
            Freshly seared over fire and delivered piping hot after sundown, just for{' '}
            <span
              style={{
                fontFamily: "'Great Vibes', cursive",
                fontSize: 'clamp(1.75rem, 2.8vw, 2.35rem)',
                color: 'var(--wf-gold-bright)',
                paddingLeft: '4px',
                verticalAlign: 'middle',
              }}
            >
              You
            </span>
          </p>

          <div className="wf-menu-grid" style={{ textAlign: 'left', marginBottom: '1.6rem' }}>
            <div className="wf-card">
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.45rem', fontWeight: 700 }}>
                Tower Burger
              </div>
              <div style={{ color: 'var(--wf-gold-bright)', fontWeight: 700, margin: '0.25rem 0 0.5rem 0' }}>
                500/- PKR
              </div>
              <div style={{ color: 'var(--wf-cream-muted)', fontSize: '0.9rem', lineHeight: 1.55 }}>
                Two fire-charred prime patties stacked high with double melted cheddar, crisp garden greens, vine tomatoes, tangy pickles, and house sauce inside toasted sesame brioche.
              </div>
            </div>
            <div className="wf-card">
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.45rem', fontWeight: 700 }}>
                Chicken Paratha Roll
              </div>
              <div style={{ color: 'var(--wf-gold-bright)', fontWeight: 700, margin: '0.25rem 0 0.5rem 0' }}>
                350/- PKR
              </div>
              <div style={{ color: 'var(--wf-cream-muted)', fontSize: '0.9rem', lineHeight: 1.55 }}>
                Crispy golden paratha layered with chargrilled chicken tikka, red onions, and signature mint-garlic crema.
              </div>
            </div>
          </div>

          <OrderButton style={{ minWidth: '220px' }} onClick={() => navigate('/menu')}>
            Order Now
          </OrderButton>
        </div>
      </section>

      {/* Room (1, 2) Background Layer: Voices of our Regulars */}
      <section
        ref={(el) => {
          roomRefs.current[3] = el;
        }}
        className="wf-room-section"
        style={BASE_SECTION_STYLE}
      >
        <div className="wf-room-inner" style={{ maxWidth: '780px' }}>
          <h2 className="wf-section-title" style={{ marginBottom: '1.5rem' }}>
            Voices of our <span>Regulars</span>
          </h2>
          <TestimonialsBox />
        </div>
      </section>

      {/* Room (1, 2) Foreground Layer: Submit Review + Main Page Footer */}
      <section
        ref={(el) => {
          roomRefs.current[4] = el;
        }}
        className="wf-room-section"
        style={BASE_SECTION_STYLE}
      >
        <div className="wf-room-inner">
          <ReviewForm noEdgeDistort={true} />
          <PageFooter />
        </div>
      </section>

      {/* Lower-Left 2D Spatial Mini-Map HUD */}
      <div className="wf-hud-glass">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 10px)',
            gridTemplateRows: 'repeat(3, 10px)',
            gap: '5px',
          }}
        >
          {ROOMS.map((r, idx) => (
            <div
              key={r.title}
              ref={(el) => {
                hudNodeRefs.current[idx] = el;
              }}
              title={r.title}
              className={`wf-hud-node ${idx === 0 ? 'active' : ''}`}
              onClick={() => !isBusyRef.current && goToRoom(idx)}
              style={{
                gridColumn: r.hudCol + 1,
                gridRow: r.hudRow + 1,
              }}
            />
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>
          <span
            ref={hudTitleRef}
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              color: '#F5EFE6',
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
            }}
          >
            {ROOMS[0].title}
          </span>
          <span
            ref={hudDirRef}
            style={{ fontSize: '0.72rem', color: '#F0CA5A', letterSpacing: '0.8px' }}
          >
            {ROOMS[0].dir}
          </span>
        </div>
      </div>
    </div>
  );
}
