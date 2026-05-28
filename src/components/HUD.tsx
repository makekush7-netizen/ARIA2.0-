import React from 'react';

interface HUDProps {
  status: string;
  visible: boolean;
}

export const HUD: React.FC<HUDProps> = ({ status, visible }) => {
  return (
    <div
      className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#1A1917] border border-[#1F1E1C] rounded-full px-5 py-2 flex items-center gap-2 text-[11px] text-[#9E9B96] tracking-[1.5px] uppercase select-none pointer-events-none transition-all duration-300 shadow-lg ${
        visible ? 'opacity-100 translateY-0' : 'opacity-0 -translate-y-2'
      }`}
    >
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#6A9E72] opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#6A9E72]"></span>
      </span>
      <span>{status}</span>
    </div>
  );
};
