import { Lock, Eye, EyeOff, Loader } from "lucide-react";
import logo from "../../../assets/images/Ghostlogo1.png";

export default function SecurityGateOverlay({
  passwordInput,
  setPasswordInput,
  passwordVisible,
  setPasswordVisible,
  passwordError,
  setPasswordError,
  handlePasswordSubmit,
  verifying
}) {
  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      style={{
        background: "linear-gradient(135deg, #0d0d1f 0%, #141428 50%, #1e0f3a 100%)",
      }}
    >
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 w-full max-w-sm mx-4 shadow-2xl">
        {/* Lock icon */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-full bg-purple-500/20 flex items-center justify-center">
            <Lock size={28} className="text-purple-400" />
          </div>
        </div>

        <h2 className="text-white text-xl font-bold text-center mb-2">
          This Book is Protected
        </h2>
        <p className="text-white/50 text-sm text-center mb-6">
          Enter the 6-digit security password to view this story.
        </p>

        {/* Password input */}
        <div className="relative mb-4">
          <input
            type={passwordVisible ? "text" : "password"}
            value={passwordInput}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "").slice(0, 6);
              setPasswordInput(v);
              setPasswordError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && passwordInput.length === 6) {
                handlePasswordSubmit();
              }
            }}
            placeholder="Enter 6-digit password"
            maxLength={6}
            autoFocus
            className="w-full bg-white/10 border border-white/20 text-white text-center text-lg tracking-[0.3em] rounded-xl px-4 py-3 pr-10 placeholder-white/30 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition"
          />
          <button
            type="button"
            onClick={() => setPasswordVisible(!passwordVisible)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition"
          >
            {passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {/* Error message */}
        {passwordError && (
          <p className="text-red-400 text-sm text-center mb-4">
            {passwordError}
          </p>
        )}

        {/* Submit button */}
        <button
          onClick={handlePasswordSubmit}
          disabled={passwordInput.length !== 6 || verifying}
          className={`w-full py-3 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
            passwordInput.length !== 6 || verifying
              ? "bg-purple-600/30 text-white/40 cursor-not-allowed"
              : "bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-900/40"
          }`}
        >
          {verifying ? (
            <>
              <Loader size={16} className="animate-spin" />
              Verifying…
            </>
          ) : (
            "Unlock Book"
          )}
        </button>

        {/* Branding */}
        <div className="flex items-center justify-center mt-6 gap-2 opacity-40">
          <img src={logo} alt="logo" className="w-6 h-6" />
          <span className="text-white text-xs">Ghostverse.ai</span>
        </div>
      </div>
    </div>
  );
}
