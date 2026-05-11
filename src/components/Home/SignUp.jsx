import { useState, useContext } from "react";
import api from "../../services/axiosInstance";
import { FaGhost, FaEye, FaEyeSlash, FaArrowLeft } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import ClipLoader from "react-spinners/ClipLoader";
import { Link, useNavigate } from "react-router-dom";
import { AppContext } from '../../context/AppContext'
import { trackCompleteRegistration } from '../../utils/metaPixel';

const SignUp = () => {
  const navigate = useNavigate();
  const { backendUrl, googleSignin } = useContext(AppContext);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passError, setPassError] = useState("");
  const [confirmPassError, setConfirmPassError] = useState("");
  const [resendEmailBtn, setResendEmailBtn] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [msgType, setMsgType] = useState("success"); // success | error
  const [submitting, setSubmitting] = useState(false);
  const [acceptedLegal, setAcceptedLegal] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const signup = async (data) => {
  try {
    setLoading(true);
    const response = await api.post(`${backendUrl}/api/auth/signup`, data);
    return { success: true, message: response.data.message };
  } catch (error) {
    const payload = error.response?.data;
    const errors = payload?.errors;
    const message = (Array.isArray(errors) && errors[0]?.msg) || payload?.message || "Something went wrong!";
    return {
      success: false,
      message,
    };
  } finally {
    setLoading(false);
  }
};

  const passwordValidation = (password) => {
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!regex.test(password)) {

      setPassError("Password must be at least 8 characters long and include uppercase, lowercase, number, and special character.");
      return false;
    }
    setPassError("");
    return true;
  };

    // ---------- RESEND EMAIL ----------
  const handleResend = async () => {
    if (!formData.email) {
      setMsg("Please enter your email!");
      setMsgType("error");
      return;
    }
    try {
      setResendLoading(true);
      const res = await api.post(`${backendUrl}/api/auth/resend-verification`, { email: formData.email });
      setMsg(res.data.message);
      setMsgType("success");
    } catch (err) {
      const payload = err.response?.data;
      const errors = payload?.errors;
      const message = (Array.isArray(errors) && errors[0]?.msg) || payload?.message || "Failed to resend email";
      setMsg(message);
      setMsgType("error");
    } finally {
      setResendLoading(false);
    }
  };

  // Form submission handler
const handleSubmit = async (e) => {
  e.preventDefault();

  if (!acceptedLegal) {
    setMsg("Please agree to the Terms & Conditions and Privacy Policy to create an account.");
    setMsgType("error");
    return;
  }

  if (formData.password !== formData.confirmPassword) {
    setMsg("Confirm Password does not match!");
    setMsgType("error");
    return;
  }

  // Show message FIRST
  setMsg("✅ Verification email has been sent to your email. Please check your inbox.");
  setMsgType("success");
  setResendEmailBtn(true);

  // Track signup for Meta Pixel
  trackCompleteRegistration({ content_name: 'Email Signup' });

  // Small delay so message renders before loader
  setTimeout(async () => {
    setSubmitting(true);

    const result = await signup(formData);

    if (!result.success) {
      setMsg(result.message);
      setMsgType("error");
      setResendEmailBtn(false);
    }

    setSubmitting(false);
  }, 300);
};


  return (
    <section className="relative flex items-center justify-center min-h-screen bg-gradient-to-b from-black via-[#1E1E1E] to-black text-white px-6">
      {/* Back to Home */}
      <button
        onClick={() => navigate("/")}
        className="absolute top-6 left-6 flex items-center gap-2 text-gray-300 hover:text-white transition z-20"
      >
        <FaArrowLeft />
        <span className="text-sm font-medium">Home</span>
      </button>

      {/* Background Ghost AI text */}
      <h1 className="absolute text-4xl font-bold text-white/20 select-none top-15 md:top-0">
        GHOSTVERSE AI
      </h1>

      {/* Random Ghost Icons */}
      <FaGhost className="absolute top-10 left-20 text-white/10 text-3xl animate-bounce" />
      <FaGhost className="absolute top-1/4 right-16 text-white/20 text-4xl animate-pulse" />
      <FaGhost className="absolute bottom-20 left-10 text-white/15 text-5xl animate-spin-slow" />
      <FaGhost className="absolute top-1/3 left-1/3 text-white/10 text-6xl animate-pulse" />
      <FaGhost className="absolute bottom-32 right-32 text-white/20 text-4xl animate-bounce" />
      <FaGhost className="absolute top-16 right-1/4 text-white/10 text-3xl animate-spin-slow" />
      <FaGhost className="absolute bottom-10 left-1/2 text-white/15 text-5xl animate-pulse" />
      <FaGhost className="absolute top-2/3 right-1/4 text-white/20 text-6xl animate-bounce" />
      <FaGhost className="absolute bottom-1/4 left-1/4 text-white/15 text-4xl animate-pulse" />
      <FaGhost className="absolute top-1/2 right-10 text-white/10 text-3xl animate-spin-slow" />

      {/* Sign Up Form Container */}
      <div className="relative z-10 w-full max-w-md bg-transparent backdrop-blur-lg rounded-2xl shadow-lg p-8 border border-white/10 md:mt-8">
        <h2 className="text-3xl font-bold text-center mb-6">
          Create Your Account
        </h2>
        {/* Google sign-up button */}
        <button
          type="button"
          disabled={loading}
          onClick={async () => {
            if (!acceptedLegal) {
              setMsg("Please agree to the Terms & Conditions and Privacy Policy to create an account.");
              setMsgType("error");
              return;
            }

            setLoading(true);
            try {
              await googleSignin();
            } finally {
              setLoading(false);
            }
          }}
          className="w-full bg-white text-black py-3 rounded-lg font-semibold flex items-center justify-center gap-3 mb-4 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <ClipLoader size={18} color={"#000000"} />
          ) : (
            <FcGoogle size={22} />
          )}
          {loading ? "Signing up..." : "Sign up with Google"}
        </button>

        <div className="text-center text-gray-400 text-sm mb-4">or sign up with email</div>

        {/* Form */}
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm text-gray-300">Full Name</label>
            <input
              type="text"
              placeholder="Enter your name"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="w-full mt-1 px-4 py-3 rounded-lg bg-black/40 border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300">Email</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              className="w-full mt-1 px-4 py-3 rounded-lg bg-black/40 border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30"
            />
          </div>

          <div className="relative">
            <label className="block text-sm text-gray-300">Password</label>
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={formData.password}
              onChange={(e) => {
                setFormData({ ...formData, password: e.target.value });
                passwordValidation(e.target.value);
              }}
              className="w-full mt-1 px-4 py-3 rounded-lg bg-black/40 border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30 pr-10"
            />
            <span
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-[38px] text-gray-400 cursor-pointer">
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </span>
          </div>
          {passError && <p className="text-red-500 text-sm">{passError}</p>}

          <div className="relative">
            <label className="block text-sm text-gray-300">
              Confirm Password
            </label>
            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={formData.confirmPassword}
              onChange={(e) => {
  const value = e.target.value;
  setFormData(prev => ({
    ...prev,
    confirmPassword: value
  }));

  setConfirmPassError(
    value === formData.password ? "" : "Passwords do not match!"
  );
}}

              className="w-full mt-1 px-4 py-3 rounded-lg bg-black/40 border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30 pr-10"
            />
            <span
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-[38px] text-gray-400 cursor-pointer">
              {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
            </span>
          </div>

          {confirmPassError && (
            <p className="text-red-500 text-sm">{confirmPassError}</p>
          )}

          <div className="rounded-xl border border-white/10 bg-black/30 p-4 text-sm text-gray-300">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedLegal}
                onChange={(e) => setAcceptedLegal(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-white/30 accent-purple-500"
              />
              <span>
                I agree to Ghostverse&apos;s{" "}
                <Link to="/terms-conditions" target="_blank" className="text-purple-300 hover:text-purple-200 underline">
                  Terms &amp; Conditions
                </Link>{" "}
                and{" "}
                <Link to="/privacy-policy" target="_blank" className="text-purple-300 hover:text-purple-200 underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            <p className="mt-3 text-xs leading-relaxed text-gray-400">
              You confirm you are 18+, own or have permission for uploaded content, understand Ghost uses AI to create stories and images, and allow us to process your data to provide the service.
            </p>
          </div>
          
          {msg && (
            <div
              className={`mb-4 p-3 rounded-lg text-center text-sm font-medium ${
                msgType === "success"
                  ? "bg-green-500/20 text-green-400 border border-green-500/50"
                  : "bg-red-500/20 text-red-400 border border-red-500/50"
              }`}
            >
              {msg}
            </div>
          )}

          {resendEmailBtn && (
            <div className="flex items-center gap-2">
              {resendLoading && <ClipLoader size={15} color={"#ffffff"} />}
              <p className="text-white text-sm cursor-pointer underline" onClick={handleResend}>
                Resend email
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !acceptedLegal}
            className="w-full bg-purple-400 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition cursor-pointer disabled:opacity-50">
            {submitting ? (
              <>
                <ClipLoader size={20} color={"#ffffff"} /> Signing up...
              </>
            ) : (
              "Signup"
            )}
          </button>
        </form>

        {/* Footer */}
        <p className="text-center text-gray-400 mt-6 text-sm">
          Already have an account?{" "}
          <span
            onClick={() => navigate("/signin")}
            className="text-white font-bold hover:underline cursor-pointer">
            Sign In
          </span>
        </p>
      </div>
    </section>
  );
};

export default SignUp;
