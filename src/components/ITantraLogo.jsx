import React from 'react';

/**
 * Faithful vector recreation of the official iTantra brand mark:
 * Circular dark-green background, centered white vertical waveform-style symbol,
 * and lowercase "itantra" wordmark with balanced proportions.
 * If a local `/itantra-logo.png` is supplied in public/, it can be placed alongside,
 * while this inline SVG guarantees crisp rendering at all resolutions offline.
 */
export function ITantraLogo({ size = 36, showWordmark = true, showEdge = false, vertical = false }) {
  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: vertical ? 'column' : 'row',
        alignItems: 'center',
        gap: vertical ? 10 : Math.max(8, Math.round(size * 0.28)),
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        role="img"
        aria-label="itantra official logo mark"
        style={{ flexShrink: 0, filter: 'drop-shadow(0 3px 10px rgba(0, 0, 0, 0.35))' }}
      >
        <defs>
          <radialGradient id="itantraGreenGrad" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#1b6b4b" />
            <stop offset="65%" stopColor="#0e4a33" />
            <stop offset="100%" stopColor="#083222" />
          </radialGradient>
        </defs>
        {/* Circular dark-green logo background */}
        <circle cx="50" cy="50" r="48" fill="url(#itantraGreenGrad)" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />

        {/* White waveform-style vertical symbol (symmetric vertical acoustic pulse bars) */}
        <g fill="#ffffff">
          <rect x="24" y="42" width="5.5" height="16" rx="2.75" opacity="0.88" />
          <rect x="33.5" y="33" width="5.5" height="34" rx="2.75" opacity="0.94" />
          <rect x="43" y="21" width="6" height="58" rx="3" />
          <rect x="52.5" y="27" width="6" height="46" rx="3" />
          <rect x="62" y="35" width="5.5" height="30" rx="2.75" opacity="0.94" />
          <rect x="71.5" y="43" width="5.5" height="14" rx="2.75" opacity="0.88" />
        </g>
      </svg>

      {showWordmark && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: vertical ? 'center' : 'flex-start',
            lineHeight: 1.05,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span
              style={{
                fontSize: Math.max(15, Math.round(size * 0.5)),
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: '#ffffff',
                textTransform: 'lowercase',
              }}
            >
              itantra
            </span>
            {showEdge && (
              <span
                style={{
                  fontSize: Math.max(11, Math.round(size * 0.34)),
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: '#ebb86c',
                  textTransform: 'uppercase',
                }}
              >
                Edge
              </span>
            )}
          </div>
          {!vertical && (
            <span
              style={{
                fontSize: Math.max(8, Math.round(size * 0.22)),
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: '#9bb8aa',
                marginTop: 2,
              }}
            >
              Voice Beyond Networks
            </span>
          )}
        </div>
      )}
    </div>
  );
}
