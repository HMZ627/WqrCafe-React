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
          <feFlood x="5%" y="6%" width="90%" height="88%" floodColor="#ffffff" result="innerBox" />
          <feMerge result="rawHeight">
            <feMergeNode in="blackBase" />
            <feMergeNode in="innerBox" />
          </feMerge>
          <feGaussianBlur in="rawHeight" stdDeviation="22" result="heightMap" />

          {/* 2. Smooth inward surface normals (Sobel X & Y) */}
          <feConvolveMatrix
            in="heightMap"
            order="3"
            kernelMatrix="-1 0 1 -2 0 2 -1 0 1"
            divisor="0.42"
            bias="0.5"
            edgeMode="duplicate"
            preserveAlpha="true"
            result="gx"
          />
          <feConvolveMatrix
            in="heightMap"
            order="3"
            kernelMatrix="-1 -2 -1 0 0 0 1 2 1"
            divisor="0.42"
            bias="0.5"
            edgeMode="duplicate"
            preserveAlpha="true"
            result="gy"
          />

          <feColorMatrix
            in="gx"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="rx"
          />
          <feColorMatrix
            in="gy"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="gyOnly"
          />
          <feBlend in="rx" in2="gyOnly" mode="screen" result="normalMap" />

          {/* 3. Pure unified refraction for the rest of the container (zero colour distortion) */}
          <feDisplacementMap
            in="SourceGraphic"
            in2="normalMap"
            scale="88"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispPure"
          />

          {/* 4. Strong RGB chromatic dispersion for the outer edges */}
          <feDisplacementMap
            in="SourceGraphic"
            in2="normalMap"
            scale="54"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispR"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="normalMap"
            scale="88"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispG"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="normalMap"
            scale="126"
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

          {/* 5. Edge-only mask: A = -1.35 * height + 1.12 -> 0 in center (h >= 0.83), ~1 on outer edge */}
          <feColorMatrix
            in="heightMap"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.35 0 0 0 1.12"
            result="edgeMask"
          />

          {/* 6. Composite RGB distortion strictly onto the edge mask over pure refraction */}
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
