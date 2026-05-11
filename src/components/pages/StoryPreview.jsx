import { useState, useEffect, useContext, useRef } from "react";
import { AppContext } from "../../context/AppContext";
import api from "../../services/axiosInstance";
import { useParams } from "react-router-dom";
import { BookOpen, ArrowRight, Sparkles } from "lucide-react";
import { decryptId, encryptId } from "../../utils/cryptoHelpers";
import { trackViewContent } from "../../utils/metaPixel";

const StoryPreview = () => {
  const { navigateTo } = useContext(AppContext);
  const { storyId: encryptedStoryId } = useParams();
  const storyId = decryptId(encryptedStoryId);

  const [storyText, setStoryText] = useState("");
  const [loading, setLoading] = useState(true);
  const [phase, setPhase] = useState(0); // 0=hidden, 1=icon, 2=subtitle, 3=text, 4=button
  const containerRef = useRef(null);

  // Track story preview view for Meta Pixel
  useEffect(() => {
    trackViewContent({ content_type: 'story_preview', content_name: 'Story Preview' });
  }, []);

  useEffect(() => {
    let cancelled = false;
    let pollTimer = null;

    const fetchStory = async () => {
      try {
        const res = await api.get(`/api/v1/story/${storyId}`);
        const story = res.data.data?.story || res.data.data;
        // Backend returns pages at res.data.data.pages (separate from story)
        const pages = res.data.data?.pages || story?.pages || [];

        // Use page 1 text only — no gist fallback
        const firstPage = pages?.find(p => p.pageNumber === 1) || pages?.[0];

        if (firstPage?.text) {
          setStoryText(firstPage.text);
          setLoading(false);
        } else {
          // Pages not ready yet — poll every 3 seconds
          if (!cancelled) {
            pollTimer = setTimeout(fetchStory, 3000);
          }
        }
      } catch (err) {
        console.error("Failed to fetch story:", err);
        setStoryText("Something magical is on its way...");
        setLoading(false);
      }
    };
    fetchStory();

    return () => {
      cancelled = true;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [storyId]);

  // Sequential premium animation phases
  useEffect(() => {
    if (!loading) {
      const timers = [
        setTimeout(() => setPhase(1), 600),    // Icon fades in
        setTimeout(() => setPhase(2), 1800),   // Subtitle fades in
        setTimeout(() => setPhase(3), 3000),   // Story text starts appearing
        setTimeout(() => setPhase(4), 10000),  // Continue button after 10s
      ];
      return () => timers.forEach(clearTimeout);
    }
  }, [loading]);

  const handleContinue = () => {
    navigateTo(`/titlegenerator/${encryptId(storyId)}`);
  };

  // Split text into sentences for staggered animation
  const sentences = storyText
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.trim().length > 0);

  return (
    <div className="min-h-screen w-full bg-black text-white flex flex-col items-center justify-center px-4 sm:px-6 py-10 relative overflow-hidden">
      {/* Background ambiance */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Central purple glow */}
        <div
          className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(168,85,247,0.08) 0%, rgba(168,85,247,0.03) 40%, transparent 70%)",
            animation: "breathe 8s ease-in-out infinite",
          }}
        />
        {/* Bottom gradient */}
        <div
          className="absolute bottom-0 left-0 right-0 h-60"
          style={{
            background:
              "linear-gradient(to top, rgba(168,85,247,0.04), transparent)",
          }}
        />
        {/* Top subtle vignette */}
        <div
          className="absolute top-0 left-0 right-0 h-40"
          style={{
            background:
              "linear-gradient(to bottom, rgba(0,0,0,0.4), transparent)",
          }}
        />
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex flex-col items-center gap-5">
          <div style={{ animation: "breathe 3s ease-in-out infinite" }}>
            <BookOpen className="w-14 h-14 text-purple-400/60" />
          </div>
          <p className="text-gray-500 text-base tracking-wide animate-pulse">
            Opening your story...
          </p>
        </div>
      )}

      {/* Main content */}
      {!loading && (
        <div className="relative z-10 max-w-2xl w-full flex flex-col items-center">
          {/* Decorative line */}
          <div
            className="w-12 h-[1px] mb-8 transition-all ease-out"
            style={{
              background: "linear-gradient(90deg, transparent, rgba(168,85,247,0.5), transparent)",
              transitionDuration: "2000ms",
              opacity: phase >= 1 ? 1 : 0,
              width: phase >= 1 ? "3rem" : "0rem",
            }}
          />

          {/* Header icon */}
          <div
            className="mb-6 transition-all ease-out"
            style={{
              transitionDuration: "2000ms",
              opacity: phase >= 1 ? 1 : 0,
              transform: phase >= 1 ? "translateY(0) scale(1)" : "translateY(12px) scale(0.9)",
            }}
          >
            <div className="relative">
              <BookOpen className="w-9 h-9 text-purple-400/80" />
              <Sparkles
                className="w-3.5 h-3.5 text-purple-300/60 absolute -top-1.5 -right-2.5"
                style={{ animation: "twinkle 3s ease-in-out infinite" }}
              />
            </div>
          </div>

          {/* Subtitle */}
          <p
            className="text-purple-300/50 text-xs tracking-[0.3em] uppercase mb-10 transition-all ease-out"
            style={{
              transitionDuration: "2500ms",
              opacity: phase >= 2 ? 1 : 0,
              transform: phase >= 2 ? "translateY(0)" : "translateY(8px)",
              letterSpacing: phase >= 2 ? "0.3em" : "0.1em",
            }}
          >
            Your story begins
          </p>

          {/* Story text — sentence by sentence, slow and cinematic */}
          <div
            ref={containerRef}
            className="text-center space-y-5 mb-16 px-4"
          >
            {sentences.map((sentence, index) => (
              <p
                key={index}
                className="text-gray-300/90 text-base sm:text-lg leading-loose font-light transition-all ease-out"
                style={{
                  transitionDuration: "2000ms",
                  transitionDelay: `${index * 800}ms`,
                  opacity: phase >= 3 ? 1 : 0,
                  transform: phase >= 3
                    ? "translateY(0)"
                    : "translateY(16px)",
                  filter: phase >= 3
                    ? "blur(0px)"
                    : "blur(4px)",
                }}
              >
                {sentence.trim()}
              </p>
            ))}
          </div>

          {/* Continue button — appears after 10 seconds */}
          <button
            onClick={handleContinue}
            className="group flex items-center gap-3 px-10 py-4 rounded-full text-white font-medium text-base transition-all ease-out cursor-pointer"
            style={{
              background: phase >= 4
                ? "linear-gradient(135deg, rgba(147,51,234,0.9) 0%, rgba(124,58,237,0.9) 100%)"
                : "transparent",
              boxShadow: phase >= 4
                ? "0 0 40px rgba(147,51,234,0.15), 0 4px 20px rgba(0,0,0,0.3)"
                : "none",
              border: phase >= 4
                ? "1px solid rgba(168,85,247,0.3)"
                : "1px solid transparent",
              transitionDuration: "2000ms",
              opacity: phase >= 4 ? 1 : 0,
              transform: phase >= 4
                ? "translateY(0) scale(1)"
                : "translateY(20px) scale(0.95)",
              pointerEvents: phase >= 4 ? "auto" : "none",
            }}
          >
            Continue
            <ArrowRight
              className="w-5 h-5 transition-transform duration-500 group-hover:translate-x-1.5"
            />
          </button>
        </div>
      )}

      {/* Premium keyframes */}
      <style>{`
        @keyframes breathe {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.05); }
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.1); }
        }
      `}</style>
    </div>
  );
};

export default StoryPreview;
