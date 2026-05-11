import React, { useState, useEffect, useRef } from 'react';

const CookieConsent = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isAnimatingOut, setIsAnimatingOut] = useState(false);
  const bannerRef = useRef(null);

  useEffect(() => {
    const consent = localStorage.getItem('ghostverse_cookie_consent');
    if (!consent) {
      const timer = setTimeout(() => setIsVisible(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  const dismiss = (value) => {
    setIsAnimatingOut(true);
    setTimeout(() => {
      localStorage.setItem('ghostverse_cookie_consent', JSON.stringify(value));
      setIsVisible(false);
      setIsAnimatingOut(false);
    }, 400);
  };

  const handleAcceptAll = () => {
    dismiss({ consent: 'all', timestamp: Date.now() });
  };

  const handleRejectNonEssential = () => {
    dismiss({ consent: 'essential', timestamp: Date.now() });
  };

  if (!isVisible) return null;

  return (
    <div
      ref={bannerRef}
      className={`fixed bottom-0 left-0 right-0 z-[9999] transition-transform duration-500 ease-out ${
        isAnimatingOut ? 'translate-y-full' : 'translate-y-0'
      }`}
      role="dialog"
      aria-label="Cookie consent"
    >
      <div className="border-t border-gray-700/50 bg-gray-950/95 backdrop-blur-xl shadow-[0_-8px_30px_rgba(0,0,0,0.4)]">
        <div className="max-w-7xl mx-auto px-4 py-4 md:py-5 flex flex-col md:flex-row items-start md:items-center gap-4">
          {/* Icon + Text */}
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className="shrink-0 mt-0.5 w-10 h-10 rounded-xl bg-purple-600/20 flex items-center justify-center">
              <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
              </svg>
            </div>
            <div>
              <h3 className="text-white font-semibold text-sm md:text-base leading-tight">
                🍪 We value your privacy
              </h3>
              <p className="text-gray-400 text-xs md:text-sm mt-1 leading-relaxed">
                We use cookies to enhance your browsing experience, serve personalized content, and analyze our traffic.
                By clicking <strong className="text-gray-200">"Accept All"</strong>, you consent to our use of cookies.
              </p>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto shrink-0">
            <button
              onClick={handleRejectNonEssential}
              className="px-4 py-2.5 text-xs font-medium text-gray-300 hover:text-white bg-gray-800/80 border border-gray-700 rounded-lg hover:bg-gray-700 transition-all duration-200 whitespace-nowrap"
            >
              Reject Non-Essential
            </button>
            <button
              onClick={handleAcceptAll}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-purple-600 rounded-lg hover:bg-purple-500 transition-all duration-200 shadow-lg shadow-purple-600/25 whitespace-nowrap"
            >
              Accept All
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
