import React from 'react';
import { useSecurity } from '../../context/SecurityContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';

export function SecurityWatermark() {
  const { activeUser, deviceId, watermarkTime } = useSecurity();
  const { isDark } = useTheme();
  const label = `${activeUser.userName} • ${deviceId} • ${watermarkTime}`;
  const ink = isDark ? 'rgba(241,245,249,0.036)' : 'rgba(15,23,42,0.034)';

  const encoded = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="190">
      <text x="170" y="95" text-anchor="middle" transform="rotate(-24 170 95)"
        fill="${ink}" font-family="Inter, sans-serif" font-size="11" font-weight="500" letter-spacing="0.4">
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
