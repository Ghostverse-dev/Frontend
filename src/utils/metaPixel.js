/**
 * Meta Pixel (Facebook Pixel) Utility Module
 * Pixel ID: 1034471762262212
 * Centralizes all Meta Pixel tracking calls for the Ghostverse.ai application.
 */

const META_PIXEL_ID = '1034471762262212';

/**
 * Initialize Meta Pixel — injects the fbevents.js script and calls fbq('init').
 * Should be called once on app mount (e.g., in App.jsx useEffect).
 */
export const initMetaPixel = () => {
  if (typeof window === 'undefined') return;

  // Prevent double-initialization
  if (window.fbq) return;

  /* eslint-disable */
  !function(f,b,e,v,n,t,s)
  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(window, document,'script',
  'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */

  window.fbq('init', META_PIXEL_ID);
  window.fbq('track', 'PageView');
};

// ─── Helper: safe fbq call ───────────────────────────
const fbq = (...args) => {
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq(...args);
  }
};

// ─── Standard Events ─────────────────────────────────

/** Track a page view (called automatically on route changes) */
export const trackPageView = () => {
  fbq('track', 'PageView');
};

/** Track landing page / homepage view */
export const trackViewContent = (params = {}) => {
  fbq('track', 'ViewContent', params);
};

/** Track successful user registration */
export const trackCompleteRegistration = (params = {}) => {
  fbq('track', 'CompleteRegistration', {
    content_name: 'Ghostverse Signup',
    status: true,
    ...params,
  });
};

/** Track successful sign in (Lead event) */
export const trackLead = (params = {}) => {
  fbq('track', 'Lead', {
    content_name: 'Ghostverse Login',
    ...params,
  });
};

/** Track story customization started */
export const trackCustomizeProduct = (params = {}) => {
  fbq('track', 'CustomizeProduct', {
    content_type: 'story',
    ...params,
  });
};

/** Track adding item to cart */
export const trackAddToCart = (params = {}) => {
  fbq('track', 'AddToCart', {
    currency: 'INR',
    ...params,
  });
};

/** Track checkout initiation */
export const trackInitiateCheckout = (params = {}) => {
  fbq('track', 'InitiateCheckout', {
    currency: 'INR',
    ...params,
  });
};

/** Track successful purchase */
export const trackPurchase = (params = {}) => {
  fbq('track', 'Purchase', {
    currency: 'INR',
    ...params,
  });
};

/** Track subscription purchase */
export const trackSubscribe = (params = {}) => {
  fbq('track', 'Subscribe', {
    currency: 'INR',
    ...params,
  });
};

/** Track generic custom events */
export const trackEvent = (eventName, params = {}) => {
  fbq('track', eventName, params);
};
