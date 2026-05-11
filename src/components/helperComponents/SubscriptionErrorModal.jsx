import React, { useContext, useState } from "react";
import { AppContext } from "../../context/AppContext";
import Logo from "../../assets/images/Ghostlogo1.png";

/**
 * Reusable modal for subscription / credit errors.
 *
 * Props:
 *   open        – boolean, whether the modal is visible
 *   onClose     – callback to dismiss
 *   message     – error message to display
 *   subscriptionState – "no_plan" | "expired" | "insufficient_credits"
 *   returnTo    – path to redirect back to after plan purchase
 *   storyId     – optional storyId to pass in navigation state
 */
const SubscriptionErrorModal = ({
  open,
  onClose,
  message,
  subscriptionState,
  returnTo,
  storyId,
}) => {
  const { navigateTo } = useContext(AppContext);
  const [redirecting, setRedirecting] = useState(false);

  if (!open) return null;

  // Determine button config based on subscriptionState
  const getButtonConfig = () => {
    switch (subscriptionState) {
      case "no_plan":
        return { label: "Buy a Plan", route: "/plans" };
      case "expired":
        return { label: "Buy a New Plan", route: "/plans/all" };
      case "insufficient_credits":
        return { label: "Upgrade Plan", route: "/plans/upgrade" };
      default:
        return { label: "View Plans", route: "/plans" };
    }
  };

  const { label, route } = getButtonConfig();

  const handleAction = () => {
    setRedirecting(true);
    setTimeout(() => {
      navigateTo(route, {
        state: {
          returnTo: returnTo || window.location.pathname,
          storyId: storyId || null,
          from: "subscriptionError",
        },
      });
    }, 1200);
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Close button */}
        <button style={styles.closeBtn} onClick={onClose}>
          ✕
        </button>

        {redirecting ? (
          /* Ghost GIF loading state */
          <div style={styles.loadingContainer}>
            <img src={Logo} alt="Loading..." style={styles.ghostGif} />
            <p style={styles.loadingText}>Taking you to plans...</p>
          </div>
        ) : (
          /* Error content */
          <>
            <div style={styles.iconContainer}>
              <span style={styles.icon}>⚠️</span>
            </div>
            <h3 style={styles.title}>Subscription Required</h3>
            <p style={styles.message}>
              {message || "You need an active subscription to use this feature."}
            </p>
            <button style={styles.actionBtn} onClick={handleAction}>
              {label}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.65)",
    backdropFilter: "blur(6px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
    animation: "fadeIn 0.2s ease",
  },
  modal: {
    background: "linear-gradient(145deg, #1a1a2e, #16213e)",
    borderRadius: "16px",
    border: "1px solid rgba(255,255,255,0.1)",
    padding: "32px 28px",
    maxWidth: "400px",
    width: "90%",
    textAlign: "center",
    position: "relative",
    boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
  },
  closeBtn: {
    position: "absolute",
    top: "12px",
    right: "14px",
    background: "none",
    border: "none",
    color: "#888",
    fontSize: "18px",
    cursor: "pointer",
    padding: "4px 8px",
    borderRadius: "4px",
    transition: "color 0.2s",
  },
  iconContainer: {
    marginBottom: "12px",
  },
  icon: {
    fontSize: "48px",
  },
  title: {
    color: "#fff",
    fontSize: "20px",
    fontWeight: 700,
    marginBottom: "10px",
    fontFamily: "'Inter', sans-serif",
  },
  message: {
    color: "#b0b0c0",
    fontSize: "14px",
    lineHeight: 1.6,
    marginBottom: "24px",
    fontFamily: "'Inter', sans-serif",
  },
  actionBtn: {
    background: "linear-gradient(135deg, #6c63ff, #a855f7)",
    color: "#fff",
    border: "none",
    borderRadius: "12px",
    padding: "12px 32px",
    fontSize: "15px",
    fontWeight: 600,
    cursor: "pointer",
    transition: "transform 0.15s, box-shadow 0.15s",
    boxShadow: "0 4px 20px rgba(108,99,255,0.4)",
    fontFamily: "'Inter', sans-serif",
  },
  loadingContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "20px 0",
  },
  ghostGif: {
    width: "80px",
    height: "80px",
    objectFit: "contain",
    marginBottom: "16px",
    animation: "bounce 1s infinite",
  },
  loadingText: {
    color: "#b0b0c0",
    fontSize: "14px",
    fontFamily: "'Inter', sans-serif",
  },
};

export default SubscriptionErrorModal;
