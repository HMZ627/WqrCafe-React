import React, { useEffect } from 'react';

const LENS_MAP_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
    <defs>
      <linearGradient id="rx" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="rgb(255,0,0)"/>
        <stop offset="2.5%" stop-color="rgb(128,0,0)"/>
        <stop offset="97.5%" stop-color="rgb(128,0,0)"/>
        <stop offset="100%" stop-color="rgb(0,0,0)"/>
      </linearGradient>
      <linearGradient id="gy" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="rgb(0,255,0)"/>
        <stop offset="6%" stop-color="rgb(0,128,0)"/>
        <stop offset="94%" stop-color="rgb(0,128,0)"/>
        <stop offset="100%" stop-color="rgb(0,0,0)"/>
      </linearGradient>
    </defs>
    <rect width="100" height="100" fill="rgb(0,0,0)"/>
    <rect width="100" height="100" fill="url(#rx)" style="mix-blend-mode:screen"/>
    <rect width="100" height="100" fill="url(#gy)" style="mix-blend-mode:screen"/>
  </svg>`
);

const LENS_MAP_URI = `data:image/svg+xml;charset=utf-8,${LENS_MAP_SVG}`;

export default function LiquidGlassFilter() {
  useEffect(() => {
    const ua = navigator.userAgent;
    const isChromium =
      (/Chrome\//.test(ua) || /Edg\//.test(ua)) &&
      !/CriOS|FxiOS|OPiOS/.test(ua);

    if (isChromium) {
      document.documentElement.classList.add('wf-liquid-supported');
    }

    return () => {
      document.documentElement.classList.remove('wf-liquid-supported');
    };
  }, []);

  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      style={{ position: 'fixed', width: 0, height: 0, pointerEvents: 'none' }}
    >
      <defs>
        <filter
          id="wf-liquid-edge"
          x="0"
          y="0"
          width="1"
          height="1"
          filterUnits="objectBoundingBox"
          primitiveUnits="objectBoundingBox"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={LENS_MAP_URI}
            x="0"
            y="0"
            width="1"
            height="1"
            preserveAspectRatio="none"
            result="lensMap"
          />

          {/* 2-pass Warm vs Cool RGB dispersion (cuts GPU filter cost nearly in half vs 3 passes) */}
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="0.06"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispWarm"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="0.16"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispCool"
          />

          <feColorMatrix
            in="dispWarm"
            type="matrix"
            values="1 0 0 0 0  0 0.5 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="chWarm"
          />
          <feColorMatrix
            in="dispCool"
            type="matrix"
            values="0 0 0 0 0  0 0.5 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="chCool"
          />

          <feComposite
            in="chWarm"
            in2="chCool"
            operator="arithmetic"
            k1="0"
            k2="1"
            k3="1"
            k4="0"
          />
        </filter>
      </defs>
    </svg>
  );
}
