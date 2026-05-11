import { useEffect, useState, useContext } from "react";
import { AppContext } from "../../context/AppContext";
import api from "../../services/axiosInstance";
import { useLocation, useNavigate } from "react-router-dom";
import PlansGrid from "./PlansGrid";
import { trackViewContent, trackSubscribe } from "../../utils/metaPixel";
import toast from "react-hot-toast";

const SubscriptionPlansPage = ({ mode = "initial" }) => {
  const { getPlansByContext, getProfile, navigateTo, fetchUsageLeft, fetchActiveSubscription, activeSubscription } = useContext(AppContext);
  const [plans, setPlans] = useState([]);
  const [profile, setProfile] = useState({});
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [processingPlanId, setProcessingPlanId] = useState(null); // track which plan is loading
  
  const location = useLocation();
  const navigate = useNavigate();
  
  const { from, storyId, errorMsg, returnTo } = location.state || {};
  
  // Title / Subtitle based on mode
  const pageContent = {
    initial: {
      title: "Choose Your Plan",
      subtitle: "Simple pricing. No hidden charges.",
    },
    upgrade: {
      title: "Upgrade Your Plan",
      subtitle: "Get more credits and unlock premium features.",
    },
    all: {
      title: "Subscription Plans",
      subtitle: "Select a plan that fits your needs.",
    }
  }[mode] || { title: "Plans", subtitle: "" };

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        // Now using our simplified backend context: "subscription"
        const data = await getPlansByContext("subscription");
        setPlans(data);
      } catch (err) {
        console.error("Failed to load plans", err);
        toast.error("Failed to load plans");
      } finally {
        setLoading(false);
      }
    };
    
    const fetchProfile = async () => {
      try {
        const profileData = await getProfile();
        setProfile({
          name: profileData.name,
          email: profileData.email,
          phone: profileData.phone,
        });
      } catch (err) {
        console.error("Failed to load profile", err);
      }
    };

    fetchPlans();
    fetchProfile();

    trackViewContent({ content_type: 'pricing', content_name: `${mode} Plans Page` });
  }, [mode]);

  // Make sure we have active sub loaded if upgrading
  useEffect(() => {
    if (!activeSubscription && mode === "upgrade") {
      fetchActiveSubscription();
    }
  }, [activeSubscription, mode, fetchActiveSubscription]);

  const handlePlanAction = async (plan) => {
    if (processingPayment) return;
    
    if (typeof window.Razorpay === 'undefined') {
      toast.error("Payment SDK not loaded. Please wait a moment or refresh the page.");
      return;
    }

    try {
      setProcessingPayment(true);
      setProcessingPlanId(plan._id);

      // Determine if this is an upgrade
      const isUpgrade = !!(activeSubscription?.subscription?.name && activeSubscription.subscriptionState === "active");

      // Step 1: Create Razorpay order
      const orderResponse = await api.post("/api/v1/subscriptions/order", {
        planId: plan._id
      });

      const { order } = orderResponse.data;

      // Step 2: Initialize Razorpay payment
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY,
        amount: order.amount,
        currency: order.currency,
        name: "Ghostverse.ai",
        description: `${plan.name} Subscription`,
        order_id: order.id,
        handler: async function (response) {
          try {
            // Step 3: Verify payment
            const verifyResponse = await api.post("/api/v1/subscriptions/verify", {
              orderId: order.id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });

            if (verifyResponse.data.success) {
              trackSubscribe({
                value: plan.price,
                content_name: plan.name,
              });
              
              toast.success("Payment successful!");
              await fetchUsageLeft();
              await fetchActiveSubscription();
              
              if (returnTo) {
                navigate(returnTo, { replace: true });
              } else if (from) {
                navigate(storyId ? `${from}/${storyId}` : from, { replace: true });
              } else {
                navigate("/dashboard", { replace: true });
              }
            }
          } catch (error) {
            console.error("Payment verification failed:", error);
            const msg = error.response?.data?.message || "Payment verification failed. Please contact support.";
            toast.error(`Verification Failed: ${msg}`);
          } finally {
            setProcessingPayment(false);
            setProcessingPlanId(null);
          }
        },
        prefill: {
          name: profile.name, 
          email: profile.email,
          contact: profile.phone,
        },
        theme: {
          color: "#7c3aed",
        },
        modal: {
          ondismiss: function () {
            setProcessingPayment(false);
            setProcessingPlanId(null);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      
      rzp.on("payment.failed", function (response) {
        console.error("Payment failed:", response.error);
        toast.error(`Payment failed: ${response.error.description}`);
        setProcessingPayment(false);
        setProcessingPlanId(null);
      });

      rzp.open();
    } catch (err) {
      console.error("Payment initiation error:", err);
      const msg = err.response?.data?.message || "Failed to initiate payment";
      // Cooldown protection message will be shown here
      toast.error(msg);
      setProcessingPayment(false);
      setProcessingPlanId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8">
      {errorMsg && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 text-red-200 rounded-lg max-w-3xl mx-auto text-center">
          {errorMsg}
        </div>
      )}
      <h1 className="text-4xl font-bold text-white text-center mb-4">
        {pageContent.title}
      </h1>
      <p className="text-white/60 text-center mb-12">
        {pageContent.subtitle}
      </p>

      {/* Render current plan banner if we are upgrading */}
      {mode === "upgrade" && activeSubscription?.subscription?.name && (
        <div className="max-w-3xl mx-auto mb-10 p-6 rounded-2xl bg-gradient-to-r from-purple-900/40 to-pink-900/40 border border-purple-500/30 text-center">
          <p className="text-gray-300 mb-2">You are currently on the</p>
          <h2 className="text-2xl font-bold text-white">{activeSubscription.subscription.name} Plan</h2>
        </div>
      )}

      {/* We intercept the PlansGrid to pass our specific loading/disabled states inside */}
      <PlansGrid
        plans={plans}
        context="subscription"
        onAction={handlePlanAction}
        processingPayment={processingPayment}
        processingPlanId={processingPlanId}
      />
    </div>
  );
};

export default SubscriptionPlansPage;
