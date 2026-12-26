import React from 'react';
import { useSecurity } from '../../context/SecurityContext.jsx';

/**
 * Subtle diagonal repeating watermark across student data panes to deter phone-camera leaks.
 */
export function SecurityWatermark() {
  const { activeUser, deviceId, watermarkTime } = useSecurity();
  const label = `${activeUser.userName} • ${deviceId} • ${watermarkTime}`;

  // Use SVG pattern background for crisp non-interactive diagonal watermark
  const encoded = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180">
      <text x="160" y="90" text-anchor="middle" transform="rotate(-24 160 90)"
        fill="rgba(15,23,42,0.042)" font-family="Inter, sans-serif" font-size="11" font-weight="600" letter-spacing="0.4">
        ${label}
      </text>
    </svg>`
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      style={{
        backgroundImage: `url("data:image/svg+xml,${encoded}")`,
        backgroundRepeat: 'repeat',
      }}
    />
  );
}
