import React, { useEffect, useState, useContext } from "react";
import {
  CreditCard,
  ChevronLeft,
  User,
  Mail,
  Phone,
  MapPin,
  Home,
  Package,
  Check,
  Minus,
  Plus,
  Tag,
  X,
  Loader2,
} from "lucide-react";
import api from "../../services/axiosInstance";
import { useCart } from "../../context/CartContext";
import { AppContext } from "../../context/AppContext";
import { useParams, useNavigate } from "react-router-dom";
import { decryptId } from '../../utils/cryptoHelpers';
import { trackInitiateCheckout, trackPurchase } from '../../utils/metaPixel';
import toast from "react-hot-toast";

const Checkout = () => {
  const { storyId: encryptedStoryId } = useParams();
  const storyId = encryptedStoryId ? decryptId(encryptedStoryId) : undefined;
  const navigate = useNavigate();
  const { navigateTo } = useContext(AppContext);
  const { cart, totalPrice, clearCart } = useCart();

  // Determine checkout mode: 'single' or 'cart'
  const checkoutMode = storyId ? "single" : "cart";

  /* ------------------ SINGLE ORDER STATE ------------------ */
  const [story, setStory] = useState(null);
  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [quantity, setQuantity] = useState(1);

  /* ------------------ ADDRESS STATE ------------------ */
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  const [addressError, setAddressError] = useState("");

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    houseNumber: "",
    streetName: "",
    city: "",
    state: "",
    zipCode: "",
  });

  /* ------------------ COUPON STATE ------------------ */
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponApplied, setCouponApplied] = useState(false);
  const [appliedCouponCode, setAppliedCouponCode] = useState("");
  const [couponError, setCouponError] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  /* ------------------ LOADING & PAYMENT ------------------ */
  const [loading, setLoading] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);

  /* ------------------ FETCH STORY & PLANS (Single Mode) ------------------ */
  useEffect(() => {
    if (checkoutMode === "single" && storyId) {
      const fetchStoryAndPlans = async () => {
        try {
          setLoading(true);
          const [storyRes, plansRes] = await Promise.all([
            api.get(`/api/v1/story/${storyId}`),
            api.get("/api/v1/subscriptions/plans/byShowOnContext?context=purchase"),
          ]);

          const storyData = storyRes.data.story || storyRes.data.data || storyRes.data.result;
          const fetchedStory = storyData.story || storyData;
          setStory(fetchedStory);

          // Filter plans: show plan if no pageNumber restriction OR plan.pageNumber matches book's numOfPages × 2
          const bookPages = fetchedStory?.numOfPages;
          const allPlans = plansRes.data.plans || [];
          const compatiblePlans = allPlans.filter(
            (p) => !p.pageNumber || p.pageNumber === bookPages * 2
          );

          setPlans(compatiblePlans);

          // Auto-select first compatible plan
          if (compatiblePlans.length > 0) {
            setSelectedPlan(compatiblePlans[0]);
          }
        } catch (err) {
          console.error("Error fetching story/plans:", err);
          alert("Failed to load story details");
        } finally {
          setLoading(false);
        }
      };

      fetchStoryAndPlans();
    }
  }, [checkoutMode, storyId]);

  /* ------------------ FETCH ADDRESSES ------------------ */
  useEffect(() => {
    api
      .get("/api/v1/address")
      .then((res) => {
        setAddresses(res.data.data || []);
      })
      .catch((err) => {
        console.error("Error fetching addresses:", err);
      });

    // Track checkout initiation for Meta Pixel
    trackInitiateCheckout({
      value: checkoutMode === 'cart' ? totalPrice : 0,
      num_items: checkoutMode === 'cart' ? cart.length : 1,
    });
  }, []);

  /* ------------------ ADDRESS SELECT ------------------ */
  const handleAddressSelect = (address) => {
    setAddressError("");
    if (selectedAddressId === address._id) {
      setSelectedAddressId(null);
      setFormData({
        fullName: "",
        email: "",
        phoneNumber: "",
        houseNumber: "",
        streetName: "",
        city: "",
        state: "",
        zipCode: "",
      });
      return;
    }

    setSelectedAddressId(address._id);
    setFormData({
      fullName: address.fullName || "",
      email: address.email || "",
      phoneNumber: address.phoneNumber || "",
      houseNumber: address.houseNumber || "",
      streetName: address.streetName || "",
      city: address.city || "",
      state: address.state || "",
      zipCode: address.zipCode || "",
    });
  };

  /* ------------------ CALCULATE TOTAL ------------------ */
  const getSubtotal = () => {
    if (checkoutMode === "single" && selectedPlan) {
      return selectedPlan.price * quantity;
    }
    return totalPrice;
  };

  const getDiscountAmount = () => {
    if (!couponApplied) return 0;
    return Math.round((getSubtotal() * couponDiscount) / 100 * 100) / 100;
  };

  const calculateTotal = () => {
    return getSubtotal() - getDiscountAmount();
  };

  /* ------------------ COUPON HANDLERS ------------------ */
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponError("Please enter a coupon code");
      return;
    }

    try {
      setApplyingCoupon(true);
      setCouponError("");

      const res = await api.post("/api/v1/coupons/apply", { code: couponCode.trim() });

      if (res.data.success) {
        setCouponDiscount(res.data.discount);
        setCouponApplied(true);
        setAppliedCouponCode(res.data.code);
        setCouponError("");
      }
    } catch (err) {
      setCouponError(err.response?.data?.message || "Invalid coupon code");
      setCouponApplied(false);
      setCouponDiscount(0);
      setAppliedCouponCode("");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode("");
    setCouponDiscount(0);
    setCouponApplied(false);
    setAppliedCouponCode("");
    setCouponError("");
  };

  /* ------------------ RAZORPAY PAYMENT ------------------ */
  const initiatePayment = async () => {

    // Validate address
    const { fullName, email, phoneNumber, houseNumber, streetName, city, state, zipCode } = formData;
    
    if (!fullName || !email || !phoneNumber || !houseNumber || !streetName || !city || !state || !zipCode) {
      setAddressError("Please fill in all required address fields.");
      toast.error("Please fill in all address fields");
      return;
    }
    setAddressError("");
    

    // Validate plan for single mode
    if (checkoutMode === "single" && !selectedPlan) {
      toast.error("Please select a plan");
      return;
    }

    if (typeof window.Razorpay === 'undefined') {
      toast.error("Payment SDK not loaded. Please wait a moment or refresh the page.");
      return;
    }

    try {
      setProcessingPayment(true);

      let orderResponse;
      
      // Call different API based on checkout mode
      if (checkoutMode === "single") {
        orderResponse = await api.post("/api/v1/purchase/order/single", {
          storyId: story._id || story.story._id,
          planId: selectedPlan._id,
          quantity,
          shippingAddress: formData,
          couponCode: couponApplied ? appliedCouponCode : undefined,
        });
      } else {
        orderResponse = await api.post("/api/v1/purchase/order/cart", {
          shippingAddress: formData,
          couponCode: couponApplied ? appliedCouponCode : undefined,
        });
      }

      const { razorpayOrder, orderId } = orderResponse.data;

      // Initialize Razorpay
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: "Ghostverse.ai",
        description: checkoutMode === "single" ? "Story Purchase" : "Cart Purchase",
        order_id: razorpayOrder.id,
       handler: async function (response) {
  try {
    // Verify payment
    const verifyResponse = await api.post("/api/v1/purchase/verify", {
      orderId: razorpayOrder.id,   
      paymentId: response.razorpay_payment_id,
      signature: response.razorpay_signature,
    });

    if (verifyResponse.data.success) {
      // Track successful purchase for Meta Pixel
      trackPurchase({
        value: razorpayOrder.amount / 100, // Razorpay sends amount in paise
        content_type: checkoutMode === 'single' ? 'story_purchase' : 'cart_purchase',
        num_items: checkoutMode === 'single' ? quantity : cart.length,
      });
      navigateTo("/orderhistory");
    }
  } catch (error) {
    console.error("Payment verification failed:", error);
    const msg = error.response?.data?.message || "Payment verification failed. Please contact support.";
    toast.error(`Verification Failed: ${msg}`);
  } finally {
    setProcessingPayment(false);
  }
},
          
        prefill: {
          name: formData.fullName,
          email: formData.email,
          contact: formData.phoneNumber,
        },
        theme: {
          color: "#7c3aed",
        },
        modal: {
          ondismiss: function () {
            setProcessingPayment(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response) {
        toast.error(`Payment failed: ${response.error.description || "Please try again."}`);
        setProcessingPayment(false);
      });
      
      rzp.open();
    } catch (err) {
      console.error("Payment error:", err);
      toast.error(err.response?.data?.message || "Payment initialization failed");
      setProcessingPayment(false);
    }
  };

  /* ------------------ STYLES ------------------ */
  const inputClasses =
    "w-full bg-gray-900/50 border border-gray-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 placeholder:text-gray-600";

  const labelClasses =
    "text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block flex items-center gap-2";

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-r from-black to-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-r from-black to-gray-900 py-8 px-4">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ---------------- LEFT ---------------- */}
        <div className="lg:col-span-2">
          <button
            onClick={() => navigate(checkoutMode === "single" ? -1 : "/cart")}
            className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
          >
            <ChevronLeft size={20} /> Back
          </button>

          {/* PLAN SELECTION (Single Mode Only) */}
          {checkoutMode === "single" && story && (
            <div className="mb-8">
              <h2 className="text-lg font-bold text-white mb-4">Select Your Plan</h2>
              
              {/* Story Preview */}
              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 mb-6 flex gap-4">
                <img
                  src={story.coverImage?.s3Url}
                  alt={story.title}
                  className={`rounded-xl object-cover border border-gray-700 ${
                    story.orientation === "Landscape"
                      ? "w-32 h-24"
                      : story.orientation === "Portrait"
                      ? "w-24 h-32"
                      : "w-28 h-28"
                  }`}
                />
                <div>
                  <h3 className="text-white font-semibold text-lg mb-1">
                    {story.title}
                  </h3>
                  <p className="text-sm text-gray-400">
                    {story.numOfPages} pages • {story.orientation}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {story.genre}
                  </p>
                </div>
              </div>

              {/* Plans Grid - Similar to AddToCartPage */}
              {plans.length === 0 ? (
                <div className="text-center py-8 bg-gray-900/40 border border-gray-800 rounded-2xl">
                  <p className="text-2xl mb-2">📄</p>
                  <p className="text-gray-300 font-semibold">No plans available for this book</p>
                  <p className="text-gray-500 text-sm mt-1">
                    This book has {story?.numOfPages} pages. No purchase plans are currently configured for this page count.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                  {plans.map((plan) => (
                    <div
                      key={plan._id}
                      onClick={() => setSelectedPlan(plan)}
                      className={`cursor-pointer border rounded-2xl p-5 transition-all ${
                        selectedPlan?._id === plan._id
                          ? "border-purple-500 bg-purple-500/10 shadow-lg shadow-purple-500/20"
                          : "border-gray-800 bg-gray-900/50 hover:border-gray-600"
                      }`}
                    >
                      {/* Plan Header */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="text-white font-bold text-lg mb-1">
                            {plan.name}
                          </h3>
                          <p className="text-3xl font-bold text-purple-400">
                            ₹{plan.price}
                          </p>
                        </div>
                        {selectedPlan?._id === plan._id && (
                          <div className="bg-purple-500 rounded-full p-1.5">
                            <Check size={16} className="text-white" />
                          </div>
                        )}
                      </div>

                      {/* Page Number Badge */}
                      {plan.pageNumber && plan.pageNumber > 0 ? (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-cyan-500/10 border border-cyan-500/25 rounded-lg text-cyan-300 text-xs font-medium mb-3">
                          📄 For {plan.pageNumber}-page books
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/5 border border-white/10 rounded-lg text-white/40 text-xs mb-3">
                          📚 All book sizes
                        </div>
                      )}

                      {/* Plan Description */}
                      <p className="text-sm text-gray-400 mb-3 line-clamp-2">
                        {plan.description}
                      </p>

                      {/* Plan Features */}
                      {plan.features && plan.features.length > 0 && (
                        <ul className="space-y-1.5">
                          {plan.features.slice(0, 3).map((feature, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-xs text-gray-300">
                              <span className="text-purple-400 mt-0.5">✓</span>
                              <span>{feature}</span>
                            </li>
                          ))}
                          {plan.features.length > 3 && (
                            <li className="text-xs text-purple-400">
                              +{plan.features.length - 3} more features
                            </li>
                          )}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Quantity Selector */}
              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
                <label className="text-white font-semibold mb-3 flex items-center gap-2">
                  <Package size={18} className="text-purple-400" />
                  Quantity
                </label>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-12 h-12 rounded-full border-2 border-gray-700 hover:border-purple-500 text-white flex items-center justify-center transition-colors"
                  >
                    <Minus size={20} />
                  </button>
                  <span className="text-white font-bold text-2xl min-w-[40px] text-center">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-12 h-12 rounded-full border-2 border-gray-700 hover:border-purple-500 text-white flex items-center justify-center transition-colors"
                  >
                    <Plus size={20} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CART PREVIEW (Cart Mode Only) */}
          {checkoutMode === "cart" && cart.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-bold text-white mb-4">Your Items</h2>
              <div className="flex gap-4 overflow-x-auto pb-2">
                {cart.map((item) => (
                  <div
                    key={item._id}
                    className="min-w-[140px] bg-gray-900/60 border border-gray-800 rounded-xl p-3"
                  >
                    <img
                      src={item.storyId.coverImage?.s3Url}
                      alt={item.storyId.title}
                      className="w-full h-32 object-cover rounded-lg mb-2"
                    />
                    <p className="text-sm font-semibold text-white truncate">
                      {item.storyId.title}
                    </p>
                    <p className="text-xs text-purple-400">
                      {item.planId.name} • Qty {item.quantity}
                    </p>
                    <p className="text-xs text-gray-400">
                      • per book {item.planId.price} INR 
                    </p>
                    <p className="text-xs text-gray-400">
                      • total {item.planId.price * item.quantity} INR
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SAVED ADDRESSES */}
          {addresses.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-bold text-white mb-4">
                Saved Addresses
              </h2>

              <div className="grid gap-4">
                {addresses.map((address) => {
                  const selected = selectedAddressId === address._id;

                  return (
                    <div
                      key={address._id}
                      onClick={() => handleAddressSelect(address)}
                      className={`cursor-pointer border rounded-xl p-4 transition-all
                        ${
                          selected
                            ? "border-purple-500 bg-purple-500/10"
                            : "border-gray-800 bg-gray-900/50 hover:border-gray-600"
                        }`}
                    >
                      <div className="flex items-start gap-3">
                        <MapPin
                          size={18}
                          className={selected ? "text-purple-400" : "text-gray-400"}
                        />
                        <div className="flex-1">
                          <p className="text-white font-semibold mb-1">
                            {address.fullName}
                          </p>
                          <p className="text-sm text-gray-400">
                            {address.email}
                          </p>
                          <p className="text-sm text-gray-400">
                            {address.phoneNumber}
                          </p>
                          <p className="text-sm text-gray-400 mt-2">
                            {address.houseNumber} {address.streetName}
                          </p>
                          <p className="text-sm text-gray-400">
                            {address.city}, {address.state} {address.zipCode}
                          </p>
                        </div>
                      </div>

                      {selected && (
                        <p className="text-xs text-purple-400 mt-3 flex items-center gap-1">
                          ✓ Selected • Click again to deselect
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ADDRESS FORM */}
          <div 
            className="bg-gray-900/60 border border-gray-800 rounded-3xl p-8"
            onChange={() => {
              if (addressError) setAddressError("");
            }}
          >
            <h2 className="text-xl font-bold text-white mb-6">
              Shipping Details
            </h2>

            {addressError && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-xl flex items-start gap-3">
                <span className="text-red-400 mt-0.5">⚠️</span>
                <p className="text-red-400 text-sm font-medium">{addressError}</p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6">
              <div>
                <label className={labelClasses}>
                  <User size={14} /> Full Name
                </label>
                <input
                  className={inputClasses}
                  value={formData.fullName}
                  onChange={(e) =>
                    setFormData({ ...formData, fullName: e.target.value })
                  }
                  placeholder="Enter your full name"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className={labelClasses}>
                    <Mail size={14} /> Email
                  </label>
                  <input
                    type="email"
                    className={inputClasses}
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="your@email.com"
                  />
                </div>

                <div>
                  <label className={labelClasses}>
                    <Phone size={14} /> Phone Number
                  </label>
                  <input
                    type="tel"
                    className={inputClasses}
                    value={formData.phoneNumber}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        phoneNumber: e.target.value,
                      })
                    }
                    placeholder="+91 1234567890"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className={labelClasses}>
                    <Home size={14} /> House Number
                  </label>
                  <input
                    className={inputClasses}
                    value={formData.houseNumber}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        houseNumber: e.target.value,
                      })
                    }
                    placeholder="123"
                  />
                </div>

                <div>
                  <label className={labelClasses}>
                    <MapPin size={14} /> Street Name
                  </label>
                  <input
                    className={inputClasses}
                    value={formData.streetName}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        streetName: e.target.value,
                      })
                    }
                    placeholder="Main Street"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className={labelClasses}>
                    <MapPin size={14} /> City
                  </label>
                  <input
                    className={inputClasses}
                    value={formData.city}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        city: e.target.value,
                      })
                    }
                    placeholder="New York"
                  />
                </div>

                <div>
                  <label className={labelClasses}>
                    <MapPin size={14} /> State
                  </label>
                  <input
                    className={inputClasses}
                    value={formData.state}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        state: e.target.value,
                      })
                    }
                    placeholder="NY"
                  />
                </div>

                <div>
                  <label className={labelClasses}>
                    <MapPin size={14} /> Zip Code
                  </label>
                  <input
                    className={inputClasses}
                    value={formData.zipCode}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        zipCode: e.target.value,
                      })
                    }
                    placeholder="10001"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ---------------- RIGHT - ORDER SUMMARY ---------------- */}
        <div className="lg:col-span-1">
          <div className="bg-gray-900 border border-gray-800 rounded-3xl p-6 sticky top-24">
            <h2 className="text-xl font-bold text-white mb-6">
              Order Summary
            </h2>

            <div className="space-y-4 mb-6">
              <div className="flex justify-between text-gray-400">
                <span>Subtotal</span>
                <span>₹{getSubtotal().toFixed(2)}</span>
              </div>

              <div className="flex justify-between text-gray-400">
                <span>Shipping</span>
                <span className="text-green-400">FREE</span>
              </div>

              {/* ---- COUPON INPUT ---- */}
              <div className="h-px bg-gray-800" />

              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block flex items-center gap-2">
                  <Tag size={14} /> Coupon Code (optional)
                </label>

                {couponApplied ? (
                  <div className="flex items-center justify-between bg-green-500/10 border border-green-500/30 rounded-xl px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Check size={16} className="text-green-400" />
                      <span className="text-green-400 font-semibold text-sm">
                        {appliedCouponCode} — {couponDiscount}% off
                      </span>
                    </div>
                    <button
                      onClick={handleRemoveCoupon}
                      className="text-gray-400 hover:text-white transition-colors"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => {
                        setCouponCode(e.target.value.toUpperCase());
                        setCouponError("");
                      }}
                      placeholder="Enter coupon code"
                      className="flex-1 bg-gray-900/50 border border-gray-800 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 placeholder:text-gray-600 uppercase"
                    />
                    <button
                      onClick={handleApplyCoupon}
                      disabled={applyingCoupon}
                      className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-2"
                    >
                      {applyingCoupon ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        "Apply"
                      )}
                    </button>
                  </div>
                )}

                {couponError && (
                  <p className="text-red-400 text-xs mt-2">{couponError}</p>
                )}
              </div>

              {/* ---- DISCOUNT LINE ---- */}
              {couponApplied && (
                <div className="flex justify-between text-green-400 text-sm">
                  <span>Discount ({couponDiscount}%)</span>
                  <span>−₹{getDiscountAmount().toFixed(2)}</span>
                </div>
              )}

              <div className="h-px bg-gray-800" />

              <div className="flex justify-between text-xl font-bold text-white">
                <span>Total</span>
                <span>₹{calculateTotal().toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={initiatePayment}
              disabled={processingPayment}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {processingPayment ? (
                <>Processing...</>
              ) : (
                <>
                  <CreditCard size={20} />
                  Pay ₹{calculateTotal().toFixed(2)}
                </>
              )}
            </button>

            <p className="text-xs text-gray-500 text-center mt-4">
              Secure 256-bit SSL encrypted payment
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;