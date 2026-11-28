import React, { useEffect } from 'react';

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
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          {/* 1. Build thick curved bezel heightmap */}
          <feFlood x="0%" y="0%" width="100%" height="100%" floodColor="#000000" result="blackBase" />
          <feFlood x="4%" y="5%" width="92%" height="90%" floodColor="#ffffff" result="innerBox" />
          <feMerge result="rawHeight">
            <feMergeNode in="blackBase" />
            <feMergeNode in="innerBox" />
          </feMerge>
          <feGaussianBlur in="rawHeight" stdDeviation="20" result="heightMap" />

          {/* 2. Compute smooth inward surface normals (Sobel X & Y) */}
          <feConvolveMatrix
            in="heightMap"
            order="3"
            kernelMatrix="-1
