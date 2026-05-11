import { useState, useEffect, useRef } from "react";
import { Eye, EyeOff, Save, Loader, Check } from "lucide-react";
import api from "../../../services/axiosInstance";

/**
 * SharingPasswordInput — 6-digit numeric password input placed beside the
 * BookOpen icon in FlipBook.jsx header.
 *
 * Props:
 *   storyId  — the raw (decrypted) story ID
 */
export default function SharingPasswordInput({ storyId }) {
  const [password, setPassword] = useState("");
  const [savedPassword, setSavedPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null); // "success" | "error"
  const [loading, setLoading] = useState(true);
  const statusTimeout = useRef(null);

  // Fetch current password on mount
  useEffect(() => {
    if (!storyId) return;
    const fetchPassword = async () => {
      try {
        const res = await api.get(`/api/v1/story/${storyId}/sharing-password`);
        const pwd = res.data.password || "";
        setPassword(pwd);
        setSavedPassword(pwd);
      } catch {
        // ignore — user may not own the story
      } finally {
        setLoading(false);
      }
    };
    fetchPassword();
  }, [storyId]);

  const isDirty = password !== savedPassword;

  const handleSave = async () => {
    if (saving) return;

    // Validate: either empty (remove password) or exactly 6 digits
    if (password !== "" && (password.length !== 6 || !/^\d{6}$/.test(password))) {
      setStatus("error");
      clearTimeout(statusTimeout.current);
      statusTimeout.current = setTimeout(() => setStatus(null), 2500);
      return;
    }

    setSaving(true);
    try {
      await api.put(`/api/v1/story/${storyId}/sharing-password`, {
        password: password || null,
      });
      setSavedPassword(password);
      setStatus("success");
    } catch {
      setStatus("error");
    } finally {
      setSaving(false);
      clearTimeout(statusTimeout.current);
      statusTimeout.current = setTimeout(() => setStatus(null), 2500);
    }
  };

  // Handle keyboard enter to save
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && isDirty) {
      e.preventDefault();
      handleSave();
    }
  };

  if (loading) return null;

  return (
    <div className="sharing-pin">
      <div className="sharing-pin__body">
        {/* Public Status Indicator */}
        {!savedPassword && (
          <span className="sharing-pin__status">
            Public
          </span>
        )}

        <div className="sharing-pin__controls">
          {/* Input */}
          <div className="sharing-pin__field">
            <input
              type={visible ? "text" : "password"}
              value={password}
              onChange={(e) => {
                // Allow only digits, max 6
                const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                setPassword(v);
              }}
              onKeyDown={handleKeyDown}
              placeholder="6-digit PIN"
              maxLength={6}
              className="sharing-pin__input"
            />
            {/* Eye toggle */}
            <button
              type="button"
              onClick={() => setVisible(!visible)}
              className="sharing-pin__visibility"
              tabIndex={-1}
              aria-label={visible ? "Hide PIN" : "Show PIN"}
            >
              {visible ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>

          {/* Save button — only visible when dirty */}
          {isDirty && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="sharing-pin__save"
            >
              {saving ? (
                <Loader size={12} className="animate-spin" />
              ) : (
                <Save size={12} />
              )}
              Save
            </button>
          )}

          {/* Status indicator */}
          {status === "success" && (
            <Check size={16} className="sharing-pin__success" />
          )}
          {status === "error" && (
            <span className="sharing-pin__error">Must be 6 digits</span>
          )}
        </div>
      </div>

      {/* Helper text */}
      <p className="sharing-pin__help">
        Add a 6-digit PIN to protect sharing. Leave empty and save for public access.
      </p>
    </div>
  );
}
