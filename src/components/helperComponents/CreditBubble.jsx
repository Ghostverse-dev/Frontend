import React, { useContext } from 'react';
import { AppContext } from '../../context/AppContext';

const CreditBubble = () => {
  const { usageLeft, navigateTo } = useContext(AppContext);

  if (!usageLeft || usageLeft.unlimited) {
    return null;
  }

  const credits = usageLeft.remainingCredits || 0;
  const total = usageLeft.totalCredits || usageLeft.remainingCredits || 1;
  const percentage = Math.min((credits / total) * 100, 100) / 100;
  const strokeDashoffset = (2 * Math.PI * 16) - (percentage * (2 * Math.PI * 16));

  return (
    <div
      className="relative w-[50px] h-[50px] sm:w-[50px] sm:h-[50px] p-2.5 flex items-center justify-center mr-1 sm:mr-3 shrink-0 bg-gray-900/60 rounded-full shadow-[0_0_10px_rgba(0,0,0,0.5)] border border-gray-700/50 cursor-pointer overflow-visible group"
    >
      {/* CUSTOM TOOLTIP */}
      <div className="absolute -bottom-8 right-1/2 translate-x-1/2 px-2.5 py-1 bg-gray-800/90 text-[10px] sm:text-[11px] text-gray-200 font-medium tracking-wide rounded-md shadow-lg border border-gray-700/60 whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-[60] backdrop-blur-sm pointer-events-none">
        {credits} Credits Remaining
      </div>

      <svg className="absolute inset-0 w-full h-full transform -rotate-90 pointer-events-none" viewBox="0 0 36 36">
        {/* Background Track */}
        <circle cx="18" cy="18" r="16" className="stroke-gray-800/80 fill-none stroke-[2.5]" />
        {/* Progress Arc */}
        <circle cx="18" cy="18" r="16" 
          className="stroke-purple-400 fill-none stroke-[2.5] transition-all duration-1000 ease-out" 
          style={{ filter: "drop-shadow(0px 0px 2px rgba(168,85,247,0.5))" }}
          strokeDasharray={2 * Math.PI * 16} 
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>
      {/* Number & Sparkles */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none gap-[2px]">
        <span className="text-[11px] font-bold text-gray-100 z-10 leading-none mt-px">{credits}</span>
      </div>
    </div>
  );
};

export default CreditBubble;
