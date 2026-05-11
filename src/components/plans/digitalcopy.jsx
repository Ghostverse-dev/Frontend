import { useEffect, useState, useContext } from "react";
import { AppContext } from "../../context/AppContext";
import api from "../../services/axiosInstance";
import { useLocation, useParams } from "react-router-dom";
import PlansGrid  from "./PlansGrid";
import { decryptId, encryptId } from "../../utils/cryptoHelpers";
import toast from "react-hot-toast";

const DigitalCopy = () => {
  const { getPlansByContext, getProfile, navigateTo } = useContext(AppContext);
  const [plans, setPlans] = useState([]);
  const [profile, setProfile] = useState({});
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [processingPlanId, setProcessingPlanId] = useState(null);
  const location = useLocation();
  const { storyId: encryptedStoryId } = useParams();
  const storyId = encryptedStoryId ? decryptId(encryptedStoryId) : null;
  
  const { from, errorMsg, returnTo } = location.state || {};
  // console.log("Navigation from:", from);

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const data = await getPlansByContext("digitalcopy");
        // console.log("Fetched digitalcopy plans:", data);
        setPlans(data);
      } catch (err) {
        console.error("Failed to load plans", err);
      } finally {
        setLoading(false);
      }
    };
    const fetchProfile = async () => {
      try {
        const profileData = await getProfile();
        // console.log("Fetched profile:", profileData);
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
  }, []);

  // Razorpay payment processing state
  const handlePlanAction = async (plan) => {
    
    if (processingPayment) return;

    if (!storyId) {
      toast.error("Story ID is required to purchase a digital copy.");
      return;
    }

    if (typeof window.Razorpay === 'undefined') {
      toast.error("Payment SDK not loaded. Please wait a moment or refresh the page.");
      return;
    }

    try {
      setProcessingPayment(true);
      setProcessingPlanId(plan._id);

      // Step 1: Create Razorpay order specifically for Digital Copy
      const orderResponse = await api.post("/api/v1/digital-copy/order", {
        storyId: storyId,
        planId: plan._id,
      });

      const { orderId, razorpayOrder } = orderResponse.data;

      // Step 2: Initialize Razorpay payment
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: "Ghostverse.ai",
        description: `Digital Copy Purchase - ${plan.name}`,
        order_id: razorpayOrder.id,
        handler: async function (response) {
          try {
            // Step 3: Verify payment
            const verifyResponse = await api.post("/api/v1/digital-copy/verify", {
              orderId: razorpayOrder.id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });

            if (verifyResponse.data.success) {
              toast.success("Payment successful! Access granted.");
              const encryptedStoryId = encryptId(storyId);
              navigateTo(returnTo || `/flipbook/${encryptedStoryId}`);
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
            // console.log("Payment cancelled by user");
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
      toast.error(msg);
      setProcessingPayment(false);
      setProcessingPlanId(null);
    }
  };

  if (loading) return <div>Loading plans...</div>;

  return (
    <>    
      <div className="py-12 px-4 sm:px-6 lg:px-8">
        {errorMsg && (
          <div className="mb-6 p-4 bg-blue-600/10 border border-blue-400 text-blue-300 rounded-lg max-w-3xl mx-auto text-center">
            {errorMsg}
          </div>
        )}
        <h1 className="text-4xl font-bold text-white text-center mb-4">
          Purchase Digital Copy
        </h1>
        <p className="text-white/60 text-center mb-12">
          Unlock the high-quality PDF download of your story book.
        </p>

        {plans.length > 0 ? (
          <PlansGrid
            plans={plans}
            context="digitalcopy"
            onAction={handlePlanAction}
            processingPayment={processingPayment}
            processingPlanId={processingPlanId}
          />
        ) : (
          <div className="text-center text-white/60 mt-8">
            <p>No digital copy plans are currently available.</p>
          </div>
        )}
      </div>
    </>
  );
};

export default DigitalCopy;
