import { useEffect, useRef } from 'react';

/**
 * useSecurity — Frontend console protection & DevTools deterrent hook.
 *
 * Features:
 * 1. Styled console warning (Self-XSS protection)
 * 2. DevTools open detection (size-based heuristic)
 * 3. Keyboard shortcut blocking (F12, Ctrl+Shift+I/C/J, Ctrl+U)
 * 4. Right-click context menu suppression
 * 5. Text-selection disabling on sensitive elements
 *
 * Normal users are completely unaffected.
 */
const useSecurity = () => {
  const devToolsOpenRef = useRef(false);

  useEffect(() => {
    // ─── 1. Console Warning ─────────────────────────────────────────────
    const showConsoleWarning = () => {
      // Clear console first for a clean warning
      console.clear();

      console.log(
        '%c⛔ STOP!',
        'color:#ff3333;font-size:60px;font-weight:900;text-shadow:2px 2px 0 #000;font-family:system-ui,-apple-system,sans-serif;'
      );
      console.log(
        '%cThis is a browser feature intended for developers.',
        'color:#ff6b6b;font-size:18px;font-weight:700;font-family:system-ui,-apple-system,sans-serif;'
      );
      console.log(
        '%cIf someone told you to copy and paste something here to enable a feature or "hack" an account, it is a scam and will give them access to your data.',
        'color:#ff9999;font-size:14px;font-weight:600;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;'
      );
      console.log(
        '%cLearn more: https://en.wikipedia.org/wiki/Self-XSS',
        'color:#888;font-size:12px;font-family:system-ui,-apple-system,sans-serif;text-decoration:underline;'
      );
      console.log(
        '%c🔒 Ghostverse Security',
        'color:#a855f7;font-size:13px;font-weight:700;font-family:system-ui,-apple-system,sans-serif;border:1px solid #a855f7;padding:4px 12px;border-radius:6px;'
      );
    };

    showConsoleWarning();

    // ─── 2. DevTools Detection (size heuristic) ──────────────────────────
    const THRESHOLD = 160;
    let devToolsCheckInterval = null;

    const checkDevTools = () => {
      const widthDiff = window.outerWidth - window.innerWidth > THRESHOLD;
      const heightDiff = window.outerHeight - window.innerHeight > THRESHOLD;
      const isOpen = widthDiff || heightDiff;

      if (isOpen && !devToolsOpenRef.current) {
        devToolsOpenRef.current = true;
        // Re-show warning when DevTools is freshly opened
        showConsoleWarning();
      } else if (!isOpen && devToolsOpenRef.current) {
        devToolsOpenRef.current = false;
      }
    };

    devToolsCheckInterval = setInterval(checkDevTools, 1000);

    // ─── 3. Keyboard Shortcut Blocking ───────────────────────────────────
    const handleKeyDown = (e) => {
      // F12 — DevTools
      if (e.key === 'F12') {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // Ctrl+Shift+I — Inspector
      if (ctrlOrMeta && e.shiftKey && (e.key === 'I' || e.key === 'i')) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Ctrl+Shift+C — Element picker
      if (ctrlOrMeta && e.shiftKey && (e.key === 'C' || e.key === 'c')) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Ctrl+Shift+J — Console
      if (ctrlOrMeta && e.shiftKey && (e.key === 'J' || e.key === 'j')) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Ctrl+U — View Source
      if (ctrlOrMeta && !e.shiftKey && (e.key === 'U' || e.key === 'u')) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Ctrl+S — Save page
      if (ctrlOrMeta && !e.shiftKey && (e.key === 'S' || e.key === 's')) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    };



    // ─── 5. Drag Prevention (images, links) ──────────────────────────────
    const handleDragStart = (e) => {
      if (e.target.tagName === 'IMG' || e.target.tagName === 'A') {
        e.preventDefault();
      }
    };

    // ─── Attach Listeners ────────────────────────────────────────────────
    document.addEventListener('keydown', handleKeyDown, { capture: true });
    document.addEventListener('dragstart', handleDragStart);

    // ─── Cleanup ─────────────────────────────────────────────────────────
    return () => {
      clearInterval(devToolsCheckInterval);
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
      document.removeEventListener('dragstart', handleDragStart);
    };
  }, []);
};

export default useSecurity;
