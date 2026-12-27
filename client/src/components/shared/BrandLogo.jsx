import React from 'react';

/**
 * Custom geometric Brand Logo for EduCRM:
 * Sleek Shield + Graduation Cap emblem in Indigo-to-Teal gradient.
 */
export function BrandLogo({ inverted = false, compact = false }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0 select-none">
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-indigo-500 to-teal-500 shadow-sm ring-1 ring-white/20">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Outer shield contour */}
          <path
            d="M12 2.5L4.5 5.6V11.3C4.5 16 7.7 20.1 12 21.5C16.3 20.1 19.5 16 19.5 11.3V5.6L12 2.5Z"
            fill="rgba(255,255,255,0.14)"
            stroke="white"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Minimal graduation cap diamond */}
          <path
            d="M12 7.6L6.9 10.1L12 12.6L17.1 10.1L12 7.6Z"
            fill="white"
          />
          {/* Cap base */}
          <path
            d="M8.8 11.8V14.2C8.8 14.2 10.1 15.5 12 15.5C13.9 15.5 15.2 14.2 15.2 14.2V11.8"
            stroke="white"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {!compact && (
        <div className="min-w-0 leading-tight">
          <div
            className={`truncate text-[14px] font-bold tracking-tight ${
              inverted ? 'text-white' : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            EduCRM
          </div>
          <div
            className={`truncate text-[10px] font-medium tracking-wide ${
              inverted ? 'text-indigo-200/80' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            TAWG Creatology • Admissions
          </div>
        </div>
      )}
    </div>
  );
}
