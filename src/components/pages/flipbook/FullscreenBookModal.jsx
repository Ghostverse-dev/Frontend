import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X, ArrowLeft } from "lucide-react";

const FullscreenBookModal = ({ pages, initialPage, singlePageDimensions, spreadDimensions, onClose }) => {
  const [fsPage, setFsPage] = useState(initialPage || 0);
  const containerRef = useRef(null);
  const [fsScale, setFsScale] = useState(1);

  // Lock body scroll
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setFsPage(p => Math.min(p + 1, pages.length - 1));
      if (e.key === 'ArrowLeft') setFsPage(p => Math.max(p - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pages.length, onClose]);

  // Auto-scale to fit viewport
  useEffect(() => {
    const resize = () => {
      const vw = window.innerWidth * 0.9;
      const vh = window.innerHeight * 0.82;
      const dims = pages[fsPage]?.type === 'spread' ? spreadDimensions : singlePageDimensions;
      const scaleX = vw / dims.width;
      const scaleY = vh / dims.height;
      setFsScale(Math.min(scaleX, scaleY, 2.5));
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [fsPage, pages, singlePageDimensions, spreadDimensions]);

  const getLabel = () => {
    if (fsPage === 0) return 'Cover';
    if (fsPage === pages.length - 1) return 'Back Cover';
    return `Page ${fsPage} / ${pages.length - 2}`;
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/95 flex flex-col items-center justify-center select-none">
      {/* Back button */}
      <button
        onClick={onClose}
        className="absolute top-4 left-4 z-[70] text-white/60 hover:text-white transition-colors bg-white/10 hover:bg-white/20 rounded-full p-2"
        title="Back (Esc)"
      >
        <ArrowLeft size={28} />
      </button>

      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-[70] text-white/60 hover:text-white transition-colors bg-white/10 hover:bg-white/20 rounded-full p-2"
        title="Close (Esc)"
      >
        <X size={28} />
      </button>

      {/* Page content */}
      <div className="flex-1 flex items-center justify-center w-full relative">
        {/* Left arrow */}
        {fsPage > 0 && (
          <button
            onClick={() => setFsPage(p => p - 1)}
            className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-[70] text-white/50 hover:text-white transition bg-white/5 hover:bg-white/15 rounded-full p-2 sm:p-3"
          >
            <ChevronLeft size={36} />
          </button>
        )}

        {/* Book page */}
        <div
          ref={containerRef}
          className="transition-all duration-300"
          style={{
            ...(pages[fsPage]?.type === 'spread' ? spreadDimensions : singlePageDimensions),
            transform: `scale(${fsScale})`,
            transformOrigin: 'center center',
            borderRadius: '12px',
            overflow: 'hidden',
            boxShadow: '0 0 80px rgba(0,0,0,0.8), 0 0 20px rgba(128,90,213,0.15)',
          }}
        >
          {pages[fsPage]?.jsx}
        </div>

        {/* Right arrow */}
        {fsPage < pages.length - 1 && (
          <button
            onClick={() => setFsPage(p => p + 1)}
            className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-[70] text-white/50 hover:text-white transition bg-white/5 hover:bg-white/15 rounded-full p-2 sm:p-3"
          >
            <ChevronRight size={36} />
          </button>
        )}
      </div>

      {/* Bottom bar: page dots + label */}
      <div className="pb-4 pt-2 flex flex-col items-center gap-2">
        <p className="text-white/70 text-sm font-medium">{getLabel()}</p>
        <div className="flex gap-1.5 flex-wrap justify-center max-w-[90vw]">
          {pages.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setFsPage(idx)}
              className={`h-2 rounded-full transition-all ${idx === fsPage
                  ? 'w-8 bg-purple-500'
                  : 'w-2 bg-gray-600 hover:bg-gray-400'
                }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default FullscreenBookModal;
