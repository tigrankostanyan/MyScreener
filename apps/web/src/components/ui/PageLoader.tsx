import React from 'react';

interface PageLoaderProps {
  label?: string;
  fullScreen?: boolean;
}

export const PageLoader: React.FC<PageLoaderProps> = ({
  label = 'Loading...',
  fullScreen = false,
}) => (
  <div
    className={`w-full flex flex-col items-center justify-center gap-3 select-none ${
      fullScreen ? 'min-h-screen bg-primary text-main' : 'min-h-[65vh]'
    }`}
  >
    <div
      aria-label={label}
      role="status"
      className="h-8 w-8 rounded-full border-2 border-[#1A3654] border-t-[#24C4E8] animate-spin"
    />
    {label && <span className="text-xs font-medium text-muted tracking-wide">{label}</span>}
  </div>
);
