import { useState, useEffect, useContext, useRef } from "react";
import { AppContext } from '../../context/AppContext'
import api from "../../services/axiosInstance";
import { useParams } from "react-router-dom";
import { Loader2, Sparkles, SquarePen, WandSparkles, Info } from "lucide-react";
import { ProgressStep4 } from '../helperComponents/Steps.jsx'
import SubscriptionErrorModal from '../helperComponents/SubscriptionErrorModal';
import { decryptId, encryptId } from '../../utils/cryptoHelpers';

const TitleSelection = () => {
  const { navigateTo, fetchActiveSubscription, activeSubscription, usageLeft, fetchUsageLeft } = useContext(AppContext);
  const { storyId: encryptedStoryId } = useParams();
  const storyId = decryptId(encryptedStoryId);
  const [storyData, setStoryData] = useState(null);
  const [aiTitles, setAiTitles] = useState([]);
  const [selectedTitle, setSelectedTitle] = useState("");
  const [status, setStatus] = useState("processing");

  const [loadingTitles, setLoadingTitles] = useState(false);
  const [creatingBook, setCreatingBook] = useState(false);
  const [regenerate, setRegenerate] = useState(false);

  const [subscriptionError, setSubscriptionError] = useState(null);
  const [showCreditsPopup, setShowCreditsPopup] = useState(false);
  const [confirmTitle, setConfirmTitle] = useState(null); // popup state
  const confirmTimerRef = useRef(null);
  const [failedError, setFailedError] = useState("");

  // Handle title selection with popup
  const handleTitleSelect = (title) => {
    setSelectedTitle(title);
    setConfirmTitle(title);
    clearTimeout(confirmTimerRef.current);
    confirmTimerRef.current = setTimeout(() => setConfirmTitle(null), 2500);
  };

  useEffect(() => {
    return () => clearTimeout(confirmTimerRef.current);
  }, []);

  useEffect(() => {
    fetchStoryData();
    fetchUsageLeft();
    fetchActiveSubscription();
  }, [fetchUsageLeft, fetchActiveSubscription]);


  const fetchStoryData = async () => {
    try {
      const res = await api.get(`/api/v1/story/${storyId}`);
      const story = res.data.data.story;
      setStoryData(story);
      setSelectedTitle(story.title || "");
      if (story.status === "failed") {
        setStatus("failed");
        setFailedError(story.generationMetadata?.errorMessage || "Something went wrong. Please try again later.");
        setInterval(() => {
          setStatus("processing");
        }, 10000);
      }
    } catch (err) {
      console.error("Fetch story failed:", err);
    }
  };

  // Generate AI Titles
  const handleGenerateTitles = async () => {
    try {
      setLoadingTitles(true);
      setAiTitles([]);

      const res = await api.post("/api/v1/story/titles/generate", {
        storyId,
        selectedTitle,
        // story: storyData?.gist,
        genres: storyData?.genres || (storyData?.genre ? [storyData.genre] : [])
      });

      setAiTitles(res.data.data.titles || []);
    } catch (err) {
      console.error("Ghostverse Title fetch failed:", err);
    } finally {
      setLoadingTitles(false);
    }
  };

  // For Regenerate Button
  const handleReGenerateTitles = async () => {
    try {
      setLoadingTitles(true);
      setAiTitles([]);

      const res = await api.post("/api/v1/story/titles/regenerate", {
        storyId,
        story: storyData?.gist,
        genres: storyData?.genres || (storyData?.genre ? [storyData.genre] : []),
        previousTitles: aiTitles,
        selectedTitle,
      });

      setAiTitles(res.data.data.titles || []);
      setRegenerate(true);

    } catch (err) {
      console.error("Ghostverse Title fetch failed:", err);
    } finally {
      setLoadingTitles(false);
    }
  };

  const handleCreateBook = async () => {
    try {
      setCreatingBook(true);

      await api.patch(`/api/v1/story/rename/${storyData._id}`, {
        title: selectedTitle,
      });

      const res = await api.post(`/api/v1/images/generate-book/${storyData._id}`, {
        title: selectedTitle,
      });

      fetchActiveSubscription();
      navigateTo(`/generatorPage/${encryptId(res.data.storyId)}?jobId=${res.data.jobId}`);

    } catch (err) {
      console.error(err);
      // Handle subscription/credit errors
      if (err?.response?.status === 402 && err?.response?.data?.subscriptionState) {
        setSubscriptionError({
          message: err.response.data.message,
          subscriptionState: err.response.data.subscriptionState,
          returnTo: `/titlegenerator/${encryptId(storyId)}`,
          storyId,
        });
      } else if (err?.response?.data?.message === "No active subscription") {
        setSubscriptionError({
          message: "You don't have any active plan. Please buy a plan to proceed.",
          subscriptionState: "no_plan",
          returnTo: `/titlegenerator/${encryptId(storyId)}`,
          storyId,
        });
      }
    } finally {
      setCreatingBook(false);
    }
  };


  const numPages = storyData?.numOfPages || 1;
  const perPageCost = usageLeft?.creditCost?.perPage
    ?? activeSubscription?.plan?.creditCost?.perPage
    ?? activeSubscription?.subscription?.creditCost?.perPage
    ?? 1;
  const backgroundsCost = usageLeft?.creditCost?.backgrounds
    ?? activeSubscription?.plan?.creditCost?.backgrounds
    ?? activeSubscription?.subscription?.creditCost?.backgrounds
    ?? 1;
  const coverCost = usageLeft?.creditCost?.cover
    ?? activeSubscription?.plan?.creditCost?.cover
    ?? activeSubscription?.subscription?.creditCost?.cover
    ?? 1;

  const creditsForBook = coverCost * 2;
  const creditsForPages = perPageCost * numPages;
  const creditsForBackgrounds = backgroundsCost * numPages;
  const requiredCredits = creditsForBook + creditsForPages + creditsForBackgrounds;

  return (
    <div className="min-h-screen w-full bg-black text-white flex flex-col items-center px-6 py-10">
      <ProgressStep4 />
      {/* error */}
      {status === "failed" && (
        <div className="mt-6 mx-auto max-w-lg p-4 bg-red-900/20 border border-red-800/40 rounded-xl backdrop-blur-sm">
          <p className="text-red-300 text-sm font-medium mb-1">⚠️ Generation Failed</p>
          <p className="text-red-400/90 text-xs leading-relaxed">
            {failedError || "Something went wrong. Please try again later."}
          </p>
        </div>
      )}
      <div className="p-6 py-10 relative max-w-3xl w-full text-white">
        {/* MAIN HEADING */}
        <h1 className="text-3xl font-bold text-purple-400 mb-4">
          Choose Your Book Title
          <small className="text-gray-500 text-sm ml-2">(This story deserves a name)</small>
        </h1>

        {/* CURRENT TITLE */}
        <p className="text-gray-300 mb-2">
          You can use your own title or choose one created by Ghostverse.
        </p>


        <div className="bg-gray-800 p-4 rounded-lg border border-gray-700 mb-6">
          <h2 className="text-xl font-semibold text-purple-300 mb-2">
            Current Title
          </h2>
          <p className="text-lg">{storyData?.title || "—"}</p>
        </div>


        {/* Generate AI Titles Button */}
        {!regenerate ? (
          <button
            className="w-full bg-purple-600 hover:bg-purple-700 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={handleGenerateTitles}
            disabled={loadingTitles}
          >
            {loadingTitles ? (
              <>
                <Loader2 className="animate-spin" />
                Creating Ghostverse Titles...
              </>
            ) : (
              <>
                <WandSparkles size={20} />
                Create Better Titles
              </>
            )}
          </button>
        ) : (
          <button
            className="w-full bg-purple-600 hover:bg-purple-700 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={handleReGenerateTitles}
            disabled={loadingTitles}
          >
            {loadingTitles ? (
              <>
                <Loader2 className="animate-spin" />
                Re-Creating Ghostverse Titles...
              </>
            ) : (
              <>
                <Sparkles size={20} />
                Show me more ways to name this
              </>
            )}
          </button>
        )}

        {/* Loader Animation (not overlay) */}
        {loadingTitles && (
          <div className="mt-6 text-center">
            <div className="py-6 animate-pulse text-purple-300">
              <p className="text-lg">✨Crafting Better Titles...<SquarePen className="inline" /></p>
            </div>
          </div>
        )}

        {/* AI GENERATED TITLES */}
        {aiTitles.length > 0 && (
          <div className="mt-6">
            <h2 className="text-xl font-bold text-purple-300 mb-3">
              Ghostverse Created Titles
            </h2>

            <div className="flex flex-col gap-3">
              {aiTitles.map((t, index) => (
                <div
                  key={index}
                  onClick={() => handleTitleSelect(t)}
                  className={`p-3 rounded-lg cursor-pointer border
                ${selectedTitle === t ? "border-purple-500 bg-gray-700" : "border-gray-700 bg-gray-800"}`}
                >
                  {t}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CUSTOM TITLE INPUT */}
        <div className="mt-8">
          <label className="block text-purple-300 mb-2 font-semibold">
            Enter Title you Liked
          </label>
          <input
            className="w-full p-3 rounded-lg bg-gray-900 border border-gray-700 text-white"
            value={selectedTitle}
            onChange={(e) => setSelectedTitle(e.target.value)}
            placeholder="Write your book title..."
          />
        </div>

        {/* Final Submit Button */}
        <div className="mt-8 relative flex items-center justify-end px-1 mb-3">
          <button
            onClick={() => setShowCreditsPopup(!showCreditsPopup)}
            onBlur={() => setShowCreditsPopup(false)}
            className="text-gray-400 hover:text-purple-400 flex items-center gap-1.5 transition-colors text-sm bg-transparent border-none"
          >
            <Info size={16} />
            Credits usage
          </button>

          {showCreditsPopup && (
            <div className="absolute bottom-full right-0 mb-3 bg-gray-900 border border-gray-700/60 p-5 rounded-xl shadow-2xl z-10 w-[320px] font-mono text-[13px] tracking-tight backdrop-blur-md">
              <div className="flex flex-col gap-3">
                {/* Pages */}
                <div className="flex justify-between items-center text-gray-400">
                  <span className="w-24 text-gray-300">Pages:</span>
                  <span className="flex-1 text-center text-gray-500">
                    {perPageCost} × {numPages}
                  </span>
                  <span className="w-16 text-right text-white">
                    = {Number(creditsForPages.toFixed(2))}
                  </span>
                </div>

                {/* Backgrounds */}
                <div className="flex justify-between items-center text-gray-400">
                  <span className="w-24 text-gray-300">Backgrounds:</span>
                  <span className="flex-1 text-center text-gray-500">
                    {backgroundsCost} × {numPages}
                  </span>
                  <span className="w-16 text-right text-white">
                    = {Number(creditsForBackgrounds.toFixed(2))}
                  </span>
                </div>

                {/* Cover */}
                <div className="flex justify-between items-center text-gray-400">
                  <span className="w-24 text-gray-300">Cover:</span>
                  <span className="flex-1 text-center text-gray-500">
                    {coverCost} × 2
                  </span>
                  <span className="w-16 text-right text-white">
                    = {Number(creditsForBook.toFixed(2))}
                  </span>
                </div>

                <div className="h-px w-full bg-gradient-to-r from-transparent via-gray-700 to-transparent my-1" />

                {/* Total */}
                <div className="flex justify-between items-center mt-1">
                  <span className="text-gray-300 font-sans font-semibold tracking-wide uppercase text-xs">Total</span>
                  <span className="text-purple-400 font-bold text-[15px] font-sans">
                    {Number(requiredCredits.toFixed(2))} Credits
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          className="w-full bg-purple-600 hover:bg-purple-700 py-3 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          onClick={handleCreateBook}
          disabled={creatingBook || !selectedTitle.trim()}
        >
          {creatingBook ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="animate-spin" size={18} />
              Creating scenes…
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              Create My Book &nbsp; <Sparkles size={20} />{!usageLeft?.unlimited && Number(requiredCredits.toFixed(2))}
            </span>
          )}
        </button>

        {creatingBook ? (
          <div className="mt-6">
            <p className="text-center text-purple-300 mb-2">
              Creating scenes… wait for 5 to 10 minutes.
            </p>
            <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 animate-[scroll_1.5s_linear_infinite]"></div>
            </div>
          </div>
        ) : null}

      </div>

      {/* Title Selection Confirmation Popup */}
      {confirmTitle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{
            backgroundColor: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            animation: 'popupFadeIn 0.4s ease-out both',
          }}
          onClick={() => setConfirmTitle(null)}
        >
          <div
            className="relative px-8 py-6 rounded-2xl border border-purple-500/40 max-w-md mx-4 text-center pointer-events-auto"
            style={{
              background: 'linear-gradient(135deg, rgba(15,10,25,0.95) 0%, rgba(30,15,50,0.95) 100%)',
              boxShadow: '0 0 60px rgba(147,51,234,0.3), 0 0 120px rgba(147,51,234,0.1), inset 0 1px 0 rgba(255,255,255,0.05)',
              backdropFilter: 'blur(20px)',
              animation: 'popupSlideUp 0.5s cubic-bezier(0.22, 1, 0.36, 1) both',
            }}
          >
            {/* Sparkle particles */}
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              {/* <span style={{ animation: 'sparkleFloat 1.5s ease-in-out infinite', fontSize: '24px' }}>✨</span> */}
            </div>
            <div className="absolute top-2 left-6">
              <span style={{ animation: 'sparkleFloat 2s ease-in-out infinite 0.3s', fontSize: '14px', opacity: 0.6 }}>✦</span>
            </div>
            <div className="absolute top-2 right-6">
              <span style={{ animation: 'sparkleFloat 1.8s ease-in-out infinite 0.6s', fontSize: '16px', opacity: 0.5 }}>✧</span>
            </div>

            <p className="text-purple-300/80 text-sm font-medium tracking-wide mb-2">This is now your story</p>
            <h3
              className="text-2xl md:text-3xl font-bold text-white font-serif leading-snug"
              style={{
                background: 'linear-gradient(135deg, #ffffff, #c084fc, #ffffff)',
                backgroundSize: '200% auto',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                animation: 'titleShine 3s linear infinite',
              }}
            >
              {confirmTitle}
            </h3>

            {/* Progress bar */}
            <div className="mt-4 w-full h-0.5 bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
                style={{ animation: 'popupProgress 2.5s linear both' }}
              />
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes popupFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes popupSlideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes sparkleFloat {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-8px) scale(1.2); }
        }
        @keyframes titleShine {
          to { background-position: 200% center; }
        }
        @keyframes popupProgress {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>

      {/* Subscription Error Modal */}
      <SubscriptionErrorModal
        open={!!subscriptionError}
        onClose={() => setSubscriptionError(null)}
        message={subscriptionError?.message}
        subscriptionState={subscriptionError?.subscriptionState}
        returnTo={subscriptionError?.returnTo}
        storyId={subscriptionError?.storyId}
      />
    </div>
  );
};

export default TitleSelection;
