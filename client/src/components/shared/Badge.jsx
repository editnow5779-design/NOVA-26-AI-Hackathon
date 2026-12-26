import React from 'react';

export function Badge({ children, className = '', title }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  );
}
