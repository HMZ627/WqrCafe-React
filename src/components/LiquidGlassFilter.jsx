import React, { useEffect } from 'react';

const LENS_MAP_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
    <defs>
      <linearGradient id="rx" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="rgb(255,0,0)"/>
        <stop offset="50%" stop-color="rgb(128,0,0)"/>
        <stop offset="100%" stop-color="rgb(0,0,0)"/>
      </linearGradient>
      <linearGradient id="gy" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="rgb(0,255,0)"/>
        <stop offset="50%" stop-color="rgb(0,128,0)"/>
        <stop offset="100%" stop-color="rgb(0,0,0)"/>
      </linearGradient>
      <filter id="cb" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="5.5"/>
      </filter>
    </defs>
    <rect width="100" height="100" fill="rgb(0,0,0)"/>
    <rect width="100" height="100" fill="url(#rx)" style="mix-blend-mode:screen"/>
    <rect width="100" height="100" fill="url(#gy)" style="mix-blend-mode:screen"/>
    <rect x="7" y="7" width="86" height="86" rx="14" ry="14" fill="rgb(128,128,128)" filter="url(#cb)"/>
  </svg>`
);

const EDGE_MASK_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
    <defs>
      <filter id="mb" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="4.5"/>
      </filter>
      <mask id="m">
        <rect width="100" height="100" fill="#ffffff"/>
        <rect x="8" y="8" width="84" height="84" rx="14" ry="14" fill="#000000" filter="url(#mb)"/>
      </mask>
    </defs>
    <rect width="100" height="100" fill="#ffffff" mask="url(#m)"/>
  </svg>`
);

const LENS_MAP_URI = `data:image/svg+xml;charset=utf-8,${LENS_MAP_SVG}`;
const EDGE_MASK_URI = `data:image/svg+xml;charset=utf-8,${EDGE_MASK_SVG}`;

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
          <feImage
            href={EDGE_MASK_URI}
            x="0"
            y="0"
            width="1"
            height="1"
            preserveAspectRatio="none"
            result="edgeMask"
          />

          {/* Pure unified refraction (zero colour split in container center) */}
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="0.16"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispPure"
          />

          {/* Wide RGB chromatic prism split for edges only */}
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="0.08"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispR"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="0.16"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispG"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="0.25"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispB"
          />

          <feColorMatrix
            in="dispR"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="chR"
          />
          <feColorMatrix
            in="dispG"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="chG"
          />
          <feColorMatrix
            in="dispB"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="chB"
          />

          <feBlend in="chR" in2="chG" mode="screen" result="chRG" />
          <feBlend in="chRG" in2="chB" mode="screen" result="prismAll" />

          {/* Clip RGB colour distortion strictly onto outer edge bezel */}
          <feComposite in="prismAll" in2="edgeMask" operator="in" result="prismEdgeOnly" />
          <feMerge>
            <feMergeNode in="dispPure" />
            <feMergeNode in="prismEdgeOnly" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}
