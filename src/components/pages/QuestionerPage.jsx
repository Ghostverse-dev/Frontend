import { useEffect, useState, useContext, useRef } from "react";
import { AppContext } from "../../context/AppContext";
import { getConversationByStoryId, saveConversationByStoryId } from "../../utils//conversationStorage.js";
import api from "../../services/axiosInstance";
import { useParams } from "react-router-dom";
import { Send, Copy, Check } from "lucide-react";
import { ProgressStep2 } from "../helperComponents/Steps.jsx";
import { decryptId, encryptId } from '../../utils/cryptoHelpers';

const FINAL_GIST_MESSAGE = 'The Beautiful gist has been crafted.';

const LOADING_MESSAGES = [
  "Crafting your story draft...",
  "💫 Weaving the narrative...",
  "🌟 Almost there...",
  " Putting on finishing touches...",
  "🌟 Thank you for your patience...",
  "💫 Nearly done..."
];

export default function QuestionerPage() {
  const params = useParams();
  const { navigateTo, setStoryId } = useContext(AppContext);

  const [storyIdParam] = useState(params.storyId ? decryptId(params.storyId) : null);
  const [conversation, setConversation] = useState([]);
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [storyLoading, setStoryLoading] = useState(false);
  const [planError, setPlanError] = useState(null);
  const [readyForGist, setReadyForGist] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);

  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const [pendingAnswer, setPendingAnswer] = useState(null);

  // Questionnaire limits
  const MIN_QUESTIONS = 10;
  const MAX_QUESTIONS = 20;

  /* -------------------- Load from localStorage -------------------- */
  // useEffect(() => {
  //   const saved = JSON.parse(localStorage.getItem("conversationData"));
  //   if (saved?.conversation) {
  //     setConversation(saved.conversation);
  //   }
  // }, []);
  // load conversation for this storyId from DB
  useEffect(() => {
    const loadConversation = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/api/v1/story/${storyIdParam}/conversation`);

        const conv = res.data?.data?.conversation || [];

        setConversation(conv);
        saveConversationByStoryId(storyIdParam, conv);
      } catch (err) {
        console.error("Failed to load conversation:", err.message);

        // fallback to cache
        const cached = getConversationByStoryId(storyIdParam);
        if (cached) {
          setConversation(cached);
        }
      } finally {
        setLoading(false);
      }
    };

    if (storyIdParam) {
      loadConversation();
    }
  }, [storyIdParam]);

  /* -------------------- Auto Scroll -------------------- */
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation, pendingAnswer, loading]);

  // Keep focus on the input when conversation updates or loading changes
  useEffect(() => {
    if (!loading) {
      inputRef.current?.focus();
    }
  }, [conversation, loading]);

  /* -------------------- Copy handler -------------------- */
  const handleCopy = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => {
      setCopiedIndex(null);
    }, 2000);
  };

  /* -------------------- Auto-redirect when gist is ready -------------------- */
  const handleAutoRedirect = async (storyId) => {
    try {
      setStoryLoading(true);

      // Generate previews (non-blocking — failure is fine)
      let previews = null;
      try {
        const storyRes = await api.get(`/api/v1/story/${storyId}`);
        const storyObj = storyRes.data?.data?.story || {};
        const genresToSend = storyObj?.genres || [];
        const gist = storyObj?.gist || '';

        if (gist) {
          const previewRes = await api.post(`/api/v1/images/gist/preview-images`, {
            gist,
            genres: genresToSend,
            storyId,
          });
          previews = previewRes.data?.previews?.images || previewRes.data?.previews || null;
        }
      } catch (previewErr) {
        console.warn('Preview generation failed (non-fatal):', previewErr.message);
      }

      if (storyId) setStoryId(storyId);
      navigateTo(`/templateselection/${encryptId(storyId)}`, { state: { previews } });
    } catch (err) {
      console.error("Auto-redirect error:", err.message);
    } finally {
      setStoryLoading(false);
    }
  };


  /* -------------------- Next Question -------------------- */
  const handleSend = async () => {
    if (!answer.trim() || loading) return;

    const userAnswer = answer.trim();
    // optimistic UI: show pending answer while waiting for backend 
    setPendingAnswer(userAnswer);
    setAnswer("");
    setLoading(true);

    try {
      const response = await api.post("/api/v1/story/next", {
        storyId: storyIdParam,
        answer: userAnswer
      });

      const result = response.data.data;

      // Backend is the single source of truth for conversation state
      const updatedConversation = result.conversation || [];
      setConversation(updatedConversation);
      saveConversationByStoryId(storyIdParam, updatedConversation);

      // ── DETECT FINAL GIST MESSAGE ────────────────────────────────────────
      const isFinalGist =
        result?.message === FINAL_GIST_MESSAGE ||
        result?.stop_reason === 'draft_ready' ||
        result?.ready_for_gist === true;

      if (isFinalGist) {
        setPendingAnswer(null);
        setLoading(false);
        // Auto-redirect — gist already saved on backend by /next controller
        await handleAutoRedirect(storyIdParam);
        return;
      }
      // ────────────────────────────────────────────────────────────────────

      // Allow early finish button after MIN_QUESTIONS
      if (result.ready_for_gist === true) setReadyForGist(true);

      setPendingAnswer(null);
    } catch (err) {
      console.error("Next Question Error:", err.message);
      setPendingAnswer(null);
    } finally {
      setLoading(false);
    }
  };

  // Loading state for getting the final prompt
  const [loadingPhase, setLoadingPhase] = useState(0);

  useEffect(() => {
    if (!storyLoading) {
      setLoadingPhase(0);
      return;
    }

    const interval = setInterval(() => {
      setLoadingPhase((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [storyLoading]);

  const getLoadingText = () => LOADING_MESSAGES[loadingPhase];

  /* -------------------- Finish -------------------- */
  const answeredCount = conversation.filter((msg) => msg && msg.question && msg.answer).length;
  const canFinishEarly = readyForGist || answeredCount >= MIN_QUESTIONS;
  const isMaxReached = answeredCount >= MAX_QUESTIONS;

  const handleGetPrompt = async () => {
    try {
      setReadyForGist(false);
      setLoading(true);
      setStoryLoading(true);

      // Only send fully answered Q&A pairs to the gist generator
      const cleanedConversation = conversation.filter(
        (msg) => msg && msg.question && msg.answer
      );

      const response = await api.post("/api/v1/story/gist", {
        storyId: storyIdParam,
        conversation: cleanedConversation
      });

      // Robustly extract gist and storyId from multiple possible response shapes
      const storyId = response.data?.storyId || response.data?.data?.storyId || response.data?.data?._id || null;
      const gist = response.data?.data?.gist || response.data?.gist || null;

      if (!gist || gist.length < 20) {
        console.error("Invalid gist returned");
        setLoading(false);
        return;
      }

      // Generate previews via FastAPI through backend (no storage)
      let previews = null;
      // let previewFailed = false;
      try {
        // Fetch story to obtain the selected learned style(s)
        let genresToSend = [];
        try {
          const storyRes = await api.get(`/api/v1/story/${storyIdParam}`);
          const storyObj = storyRes.data?.data?.story || storyRes.data?.data || storyRes.data;
          genresToSend = storyObj?.genres || [];
        } catch (fetchErr) {
          console.warn('Failed to fetch story genres, falling back to empty genres array:', fetchErr.message);
        }

        const previewRes = await api.post(`/api/v1/images/gist/preview-images`, { gist, genres: genresToSend, storyId });
        previews = previewRes.data?.previews?.images || previewRes.data?.previews || null;
      } catch (previewErr) {
        // previewFailed = true;
        console.error('Preview generation failed:', previewErr.message);
        // setPlanError(previewErr?.response?.data?.message || "failed");
      }

      // if (previewFailed) {
      //   setLoading(false);
      //   setStoryLoading(false);
      //   return; 
      // }


      if (storyId) setStoryId(storyId);
      navigateTo(`/templateselection/${encryptId(storyId)}`, { state: { previews } });
    } catch (err) {
      console.error("Gist API Error:", err.message);
    } finally {
      setLoading(false);
      setStoryLoading(false);
    }
  };

  return (
    <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
      <ProgressStep2 />

      {/* Header */}
      {/* <div className="flex items-center justify-center py-4 border-b border-purple-600/30">
        <img src={logoImg} alt="GHOST.ai" className="h-12 mr-2" />
        <span className="text-xl font-bold">Ghostverse.ai</span>
      </div> */}

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-4">
          {conversation.length === 0 && (
            <div className="text-center text-gray-500 mt-10">
              <p className="text-lg">Loading your first question...</p>
            </div>
          )}

          {conversation.map((msg, index) => (
            <div key={index}>
              {/* Bot Question */}
              {msg.question && (
                <div className="flex justify-start mb-4">
                  <div className="relative bg-purple-900/30 border border-purple-600/30 rounded-2xl rounded-tl-sm px-5 py-3 max-w-[80%]">
                    {/* Header with copy button */}
                    <div className="flex justify-between items-center mb-1">
                      <p className="text-sm font-semibold text-purple-300">
                        Ghost
                      </p>
                      <button
                        onClick={() => handleCopy(msg.question, index)}
                        className="p-1 hover:bg-purple-700/30 rounded transition"
                      >
                        {copiedIndex === index ? (
                          <Check size={14} className="text-green-400" />
                        ) : (
                          <Copy size={14} className="text-purple-300" />
                        )}
                      </button>
                    </div>

                    {/* Question */}
                    <p className="text-gray-200">{msg.question}</p>
                  </div>
                </div>
              )}

              {/* User Answer */}
              {msg.answer && (
                <div className="flex justify-end mb-4">
                  <div className="bg-gray-800 rounded-2xl rounded-tr-sm px-5 py-3 max-w-[80%]">
                    <p className="text-sm font-semibold text-gray-400 mb-1">
                      You
                    </p>
                    <p className="text-white">{msg.answer}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
          {/* Optimistic pending answer (UI-only) */}
          {pendingAnswer && (
            <div className="flex justify-end mb-4">
              <div className="bg-gray-800 rounded-2xl rounded-tr-sm px-5 py-3 max-w-[80%] opacity-80">
                <p className="text-sm font-semibold text-gray-400 mb-1">You</p>
                <p className="text-white">{pendingAnswer}</p>
              </div>
            </div>
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-purple-900/30 border border-purple-600/30 rounded-2xl px-5 py-3">
                <div className="flex space-x-2">
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"></div>
                  <div
                    className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"
                    style={{ animationDelay: "0.1s" }}></div>
                  <div
                    className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"
                    style={{ animationDelay: "0.2s" }}></div>
                </div>
              </div>
            </div>
          )}

          {/* loading tag lines */}
          {storyLoading && (
            <div className="flex justify-center my-4 transition-opacity duration-500">
              <p className="text-purple-400 font-medium text-sm animate-pulse">
                {getLoadingText()}
              </p>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="px-6 py-6 bg-black ">
        <div className="max-w-3xl mx-auto">
          {!isMaxReached ? (
            <>
              {/* Helpful hint */}
              {conversation.length > 0 && (
                <div className="text-sm text-gray-400 mb-3">
                  Once the final draft is complete, you’ll be automatically redirected to the design selection page.
                </div>
              )}

              <div className="relative">
                {/* Textarea */}
                <textarea
                  ref={inputRef}
                  autoFocus
                  rows={1}
                  className="
                  w-full resize-none
                  bg-[#0f172a]
                  text-white
                  placeholder-gray-400
                  px-5 pr-14 py-3
                  rounded-full
                  border-2 border-purple-600
                  focus:outline-none
                  focus:ring-2 focus:ring-purple-600/40
                  scrollbar-hide
                "
                  style={{
                    scrollbarWidth: "none",
                    msOverflowStyle: "none",
                  }}
                  placeholder="Type your answer..."
                  value={answer}
                  disabled={loading || storyLoading}
                  onChange={(e) => {
                    setAnswer(e.target.value);
                    e.target.style.height = "auto";
                    e.target.style.height = `${Math.min(
                      e.target.scrollHeight,
                      120,
                    )}px`;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                />

                {/* Send Button  */}
                <button
                  onClick={handleSend}
                  disabled={loading || !answer.trim()}
                  className="
                  absolute right-4 top-1/2 -translate-y-1/2
                  flex items-center justify-center
                  text-gray-400
                  hover:text-purple-400
                  transition
                  disabled:opacity-30
                  disabled:cursor-not-allowed
                ">
                  <Send size={22} />
                </button>
              </div>

              {/* Finish Early Button */}
              {canFinishEarly && (
                <button
                  onClick={handleGetPrompt}
                  disabled={storyLoading}
                  className="mt-4 w-full bg-purple-700/40 hover:bg-purple-700 py-2 rounded-lg text-sm font-semibold transition">
                  {storyLoading
                    ? "Generating..."
                    : "Finish & Generate Story Now"}
                </button>
              )}
            </>
          ) : (
            <button
              onClick={handleGetPrompt}
              disabled={storyLoading}
              className="w-full bg-purple-600 hover:bg-purple-700 py-3 rounded-lg font-semibold transition disabled:opacity-50">
              {storyLoading ? "Generating..." : "Get My Story Summary"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
