import { useState, useEffect, useCallback, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, HelpCircle } from 'lucide-react';
import './flipbookTour.css';

const TOUR_STEPS = [
  {
    target: '#tour-book-area',
    title: 'Your Storybook',
    description: 'This is your personalized storybook! Use the arrows on the sides to flip through pages. Click any page dot below to jump directly.',
    position: 'bottom',
    icon: '📖',
  },
  {
    target: '#tour-nav-arrows',
    title: 'Navigate Pages',
    description: 'Click the left or right arrows to turn pages. You can also use your keyboard arrow keys!',
    position: 'bottom',
    icon: '⬅️➡️',
  },
  {
    target: '#tour-page-dots',
    title: 'Page Indicators',
    description: 'Each dot represents a page. The highlighted dot shows your current page. Click any dot to jump there.',
    position: 'top',
    icon: '🔘',
  },
  {
    target: '#tour-toolbar',
    title: 'Creator studio',
    description: 'Your creative control center! Use these tools to customize every page of your book.',
    position: 'right',
    icon: '🎨',
  },
  {
    target: '#tour-btn-recreate',
    title: 'Recreate Image',
    description: 'Not happy with the illustration? Click here to Re-Create a brand new image for this page.',
    position: 'right',
    icon: '🔄',
  },
  {
    target: '#tour-btn-rewrite',
    title: 'Rewrite Text',
    description: 'Want a different story version? This rewrites the text for the current page.',
    position: 'right',
    icon: '✍️',
  },
  {
    target: '#tour-btn-design',
    title: 'Design Panel',
    description: 'Open the design panel to change fonts, colors, text alignment, and text bar styles for each page.',
    position: 'right',
    icon: '🎭',
  },
  {
    target: '#tour-btn-edit-image',
    title: 'Edit Image',
    description: 'Make precise edits to the page illustration — crop, adjust, or modify the image.',
    position: 'right',
    icon: '✂️',
  },
  {
    target: '#tour-btn-faceswap',
    title: 'Face Swap (Beta)',
    description: 'Upload a photo and swap faces in the illustration to make characters look like real people!',
    position: 'right',
    icon: '🤳',
  },
  {
    target: '#tour-btn-revert',
    title: 'Revert Image',
    description: 'Made changes you don\'t like? Browse the image history and revert to a previous version.',
    position: 'right',
    icon: '⏪',
  },
  {
    target: '#tour-btn-set-cover',
    title: 'Set Cover Image',
    description: 'Choose any page image as your book cover, or pick from available options.',
    position: 'right',
    icon: '🖼️',
  },
  {
    target: '#tour-header-actions',
    title: 'Quick Actions',
    description: 'Download your book as a PDF, share it with friends, view a 3D mockup, or read in fullscreen mode.',
    position: 'bottom',
    icon: '⚡',
  },
  {
    target: '#tour-commerce-buttons',
    title: 'Order Your Book',
    description: 'Love your storybook? Order a beautifully printed hardcover copy or add it to your cart!',
    position: 'top',
    icon: '🛒',
  },
];

const STORAGE_KEY = 'ghostverse_flipbook_tour_seen';

export default function FlipbookTour({ forceShow = false, onClose }) {
  const [isActive, setIsActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState(null);
  const [tooltipStyle, setTooltipStyle] = useState({});
  const [isTransitioning, setIsTransitioning] = useState(false);
  const tooltipRef = useRef(null);

  // Check if user has seen the tour
  useEffect(() => {
    if (forceShow) {
      setIsActive(true);
      return;
    }
    const seen = localStorage.getItem(STORAGE_KEY);
    if (!seen) {
      // Small delay to let the page render first
      const timer = setTimeout(() => setIsActive(true), 1500);
      return () => clearTimeout(timer);
    }
  }, [forceShow]);

  // Calculate spotlight position for current step
  const updateSpotlight = useCallback(() => {
    const step = TOUR_STEPS[currentStep];
    if (!step) return;

    const el = document.querySelector(step.target);
    if (!el) {
      // Element not found — skip to next visible step
      if (currentStep < TOUR_STEPS.length - 1) {
        setCurrentStep(prev => prev + 1);
      }
      return;
    }

    const rect = el.getBoundingClientRect();
    const padding = 8;

    setSpotlightRect({
      top: rect.top - padding,
      left: rect.left - padding,
      width: rect.width + padding * 2,
      height: rect.height + padding * 2,
    });

    // Calculate tooltip position
    requestAnimationFrame(() => {
      const tooltipEl = tooltipRef.current;
      if (!tooltipEl) return;

      const tooltipRect = tooltipEl.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      let top, left;

      switch (step.position) {
        case 'right':
          top = rect.top + rect.height / 2 - tooltipRect.height / 2;
          left = rect.right + 20;
          // If overflows right, place left
          if (left + tooltipRect.width > vw - 20) {
            left = rect.left - tooltipRect.width - 20;
          }
          break;
        case 'left':
          top = rect.top + rect.height / 2 - tooltipRect.height / 2;
          left = rect.left - tooltipRect.width - 20;
          break;
        case 'top':
          top = rect.top - tooltipRect.height - 20;
          left = rect.left + rect.width / 2 - tooltipRect.width / 2;
          break;
        case 'bottom':
        default:
          top = rect.bottom + 20;
          left = rect.left + rect.width / 2 - tooltipRect.width / 2;
          break;
      }

      // Clamp to viewport
      top = Math.max(16, Math.min(top, vh - tooltipRect.height - 16));
      left = Math.max(16, Math.min(left, vw - tooltipRect.width - 16));

      setTooltipStyle({ top, left });
    });
  }, [currentStep]);

  useEffect(() => {
    if (!isActive) return;
    setIsTransitioning(true);
    const timer = setTimeout(() => {
      updateSpotlight();
      setIsTransitioning(false);
    }, 100);

    window.addEventListener('resize', updateSpotlight);
    window.addEventListener('scroll', updateSpotlight, true);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateSpotlight);
      window.removeEventListener('scroll', updateSpotlight, true);
    };
  }, [isActive, currentStep, updateSpotlight]);

  // Keyboard navigation
  useEffect(() => {
    if (!isActive) return;
    const handler = (e) => {
      if (e.key === 'Escape') closeTour();
      if (e.key === 'ArrowRight' || e.key === 'Enter') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isActive, currentStep]);

  const closeTour = () => {
    setIsActive(false);
    localStorage.setItem(STORAGE_KEY, 'true');
    onClose?.();
  };

  const goNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      closeTour();
    }
  };

  const goPrev = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const startTour = () => {
    setCurrentStep(0);
    setIsActive(true);
  };

  if (!isActive) {
    // Render the help button to restart tour
    return (
      <button
        onClick={startTour}
        className="tour-help-button"
        title="Take a guided tour"
        id="tour-help-btn"
      >
        <HelpCircle size={20} />
      </button>
    );
  }

  const step = TOUR_STEPS[currentStep];
  const progress = ((currentStep + 1) / TOUR_STEPS.length) * 100;

  return (
    <div className="tour-overlay" onClick={closeTour}>
      {/* SVG overlay with spotlight cutout */}
      <svg className="tour-spotlight-svg" onClick={closeTour}>
        <defs>
          <mask id="tour-spotlight-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {spotlightRect && (
              <rect
                x={spotlightRect.left}
                y={spotlightRect.top}
                width={spotlightRect.width}
                height={spotlightRect.height}
                rx="12"
                ry="12"
                fill="black"
                className="tour-spotlight-cutout"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(0, 0, 0, 0.75)"
          mask="url(#tour-spotlight-mask)"
        />
      </svg>

      {/* Spotlight ring glow */}
      {spotlightRect && (
        <div
          className="tour-spotlight-ring"
          style={{
            top: spotlightRect.top - 3,
            left: spotlightRect.left - 3,
            width: spotlightRect.width + 6,
            height: spotlightRect.height + 6,
          }}
        />
      )}

      {/* Tooltip card */}
      <div
        ref={tooltipRef}
        className={`tour-tooltip ${isTransitioning ? 'tour-tooltip-entering' : 'tour-tooltip-visible'}`}
        style={tooltipStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button className="tour-tooltip-close" onClick={closeTour}>
          <X size={16} />
        </button>

        {/* Progress bar */}
        <div className="tour-progress-bar">
          <div className="tour-progress-fill" style={{ width: `${progress}%` }} />
        </div>

        {/* Content */}
        <div className="tour-tooltip-content">
          <div className="tour-tooltip-icon">{step.icon}</div>
          <h3 className="tour-tooltip-title">{step.title}</h3>
          <p className="tour-tooltip-description">{step.description}</p>
        </div>

        {/* Navigation */}
        <div className="tour-tooltip-nav">
          <span className="tour-step-counter">
            {currentStep + 1} / {TOUR_STEPS.length}
          </span>
          <div className="tour-nav-buttons">
            {currentStep > 0 && (
              <button className="tour-nav-btn tour-nav-prev" onClick={goPrev}>
                <ChevronLeft size={16} />
                Back
              </button>
            )}
            <button className="tour-nav-btn tour-nav-next" onClick={goNext}>
              {currentStep === TOUR_STEPS.length - 1 ? 'Finish' : 'Next'}
              {currentStep < TOUR_STEPS.length - 1 && <ChevronRight size={16} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
