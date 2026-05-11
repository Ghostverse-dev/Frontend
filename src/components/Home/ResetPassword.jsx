import { useState } from "react";
import { FaGhost, FaEye, FaEyeSlash } from "react-icons/fa";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../services/axiosInstance";
import ClipLoader from "react-spinners/ClipLoader";

const ResetPassword = () => {
  const navigate = useNavigate();
  const { token } = useParams();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState(""); // 'success' or 'error'

  const passwordValidation = (pwd) => {
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!regex.test(pwd)) {
      setStatus("error");
      setMessage(
        "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character."
      );
      return false;
    }
    // clear any previous password errors
    setMessage("");
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    // Validation: stronger password rules
    if (!passwordValidation(password)) {
      return;
    }

    if (password !== confirmPassword) {
      setStatus("error");
      setMessage("Confirm Password does not match!");
      return;
    }

    if (!token) {
      setStatus("error");
      setMessage("Invalid reset link");
      return;
    }

    setLoading(true);

    try {
      const res = await api.post(`/api/auth/reset-password/${token}`, {
        password,
      });
      setStatus("success");
      setMessage(res.data.message || "Password reset successful!");
      
      // Redirect to signin after 2 seconds
      setTimeout(() => {
        navigate("/signin");
      }, 2000);
    } catch (err) {
      const payload = err.response?.data;
      const errors = payload?.errors;
      const errorMessage = (Array.isArray(errors) && errors[0]?.msg) || payload?.message || "Failed to reset password";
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
        
        <h1 className="text-3xl font-bold mb-2 text-center">Reset Password</h1>
        <p className="text-gray-400 text-center mb-6">
          Enter your new password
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
          {/* New Password */}
          <div className="relative">
            <label className="block text-sm font-medium mb-1">New Password</label>
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full mt-1 px-4 py-3 rounded-lg bg-black/40 border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30 pr-10"
            />
            <div
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-[38px] text-gray-400 cursor-pointer"
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </div>
          </div>

          {/* Confirm Password */}
          <div className="relative">
            <label className="block text-sm font-medium mb-1">Confirm Password</label>
            <input
              type={showConfirmPassword ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full mt-1 px-4 py-3 rounded-lg bg-black/40 border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30 pr-10"
            />
            <div
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-[38px] text-gray-400 cursor-pointer"
            >
              {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-500 hover:bg-purple-600 transition py-3 rounded-lg font-bold flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <ClipLoader color="#fff" size={20} />
                Resetting...
              </>
            ) : (
              "Reset Password"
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

export default ResetPassword;
