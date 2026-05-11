import { useState } from "react";
import { FaGhost } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import api from "../../services/axiosInstance";
import ClipLoader from "react-spinners/ClipLoader";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const backendUrl = import.meta.env.VITE_BACKEND_URL;
  
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState(""); // 'success' or 'error'

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const res = await api.post(`/api/auth/forgot-password`, { email });
      setStatus("success");
      setMessage(res.data.message || "Password reset link sent to your email!");
    } catch (err) {
      const payload = err.response?.data;
      const errors = payload?.errors;
      const errorMessage = (Array.isArray(errors) && errors[0]?.msg) || payload?.message || "Failed to send reset email";
      setStatus("error");
      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex justify-center items-center min-h-screen bg-gradient-to-b from-black via-[#1E1E1E] to-black text-white px-6">
      
      {/* Background Text */}
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none opacity-5">
        <h1 className="text-[15rem] font-extrabold tracking-wider text-white">
          GHOSTVERSE AI
        </h1>
      </div>

      {/* Animated ghosts */}
      {[...Array(10)].map((_, i) => (
        <FaGhost
          key={i}
          className="absolute text-white/20 animate-pulse"
          style={{
            top: `${Math.random() * 90}%`,
            left: `${Math.random() * 90}%`,
            fontSize: `${Math.random() * (60 - 20) + 20}px`,
          }}
        />
      ))}

      {/* Main Card */}
      <div className="relative z-10 bg-white/5 backdrop-blur-md border border-white/10 shadow-xl rounded-xl p-10 w-[420px]">
        
        <h1 className="text-3xl font-bold mb-2 text-center">Forgot Password</h1>
        <p className="text-gray-400 text-center mb-6">
          Enter your email to receive a password reset link
        </p>

        {/* Message */}
        {message && (
          <div
            className={`mb-4 p-3 rounded-lg text-center ${
              status === "success"
                ? "bg-green-500/20 text-green-400 border border-green-500/50"
                : "bg-red-500/20 text-red-400 border border-red-500/50"
            }`}
          >
            {message}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full mt-1 px-4 py-3 rounded-lg bg-black/40 border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-500 hover:bg-purple-600 transition py-3 rounded-lg font-bold flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <ClipLoader color="#fff" size={20} />
                Sending...
              </>
            ) : (
              "Send Reset Link"
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-6 text-center text-sm text-gray-400">
          Remember your password?{" "}
          <span
            onClick={() => navigate("/signin")}
            className="text-white font-bold hover:underline cursor-pointer"
          >
            Sign In
          </span>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
