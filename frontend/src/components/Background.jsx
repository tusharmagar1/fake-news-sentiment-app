/**
 * Background.jsx
 * Fixed, full-viewport ambient background layer.
 *
 * Renders the Prism WebGL component and overlays a gradient.
 * Adapts to the light theme by swapping the dark overlay gradient for a
 * paper-toned overlay to keep the light design looking crisp.
 */
import React from 'react';
import Prism from './Prism';

export default function Background({ theme = 'dark' }) {
  const isLight = theme === 'light';

  const overlayBg = isLight
    ? 'linear-gradient(180deg, rgba(239,233,218,0.25) 0%, rgba(239,233,218,0.70) 100%)'
    : 'linear-gradient(180deg, rgba(20,24,27,0.30) 0%, rgba(20,24,27,0.72) 100%)';

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: -100,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <div style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}>
        <Prism
          animationType="rotate"
          timeScale={0.35}
          height={3.5}
          baseWidth={5.5}
          scale={3.6}
          hueShift={0}
          colorFrequency={1.0}
          noise={isLight ? 0.3 : 0.5}
          glow={1.0}
          bloom={1.0}
          transparent={true}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: overlayBg,
          pointerEvents: 'none',
          transition: 'background 0.3s ease',
        }}
      />
    </div>
  );
}
