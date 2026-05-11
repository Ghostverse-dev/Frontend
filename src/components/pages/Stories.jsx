import React, { useEffect, useState } from 'react';
import { ArrowUpRight, ShoppingCart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Joyride from 'react-joyride';
import api from '../../services/axiosInstance';
import { useTourContext } from '../../context/TourContext';
import { storiesTourSteps, tourStyles } from '../../config/tourSteps';
import StoryMenu from '../../utils/StoryMenu';
import RenameStoryModal from '../../utils/RenameStoryModal';
import { encryptId } from '../../utils/cryptoHelpers';
import { getGenreDisplayLabel } from '../GenerateStory/questionsData';

const Stories = () => {
  const navigate = useNavigate();
  const navigateToGenerate = () => navigate('/generatestory');

  const [allStories, setAllStories] = useState([]);
  const [storiesInProgress, setStoriesInProgress] = useState([]);
  const [completedStories, setCompletedStories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // menu state ----------------
  const [openMenuId, setOpenMenuId] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [storyToDelete, setStoryToDelete] = useState(null);
  const [delLoading, setDelLoading] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [storyToRename, setStoryToRename] = useState(null);

  // Pagination state
  const [inProgressPage, setInProgressPage] = useState(1);
  const [completedPage, setCompletedPage] = useState(1);
  const ITEMS_PER_PAGE = 3;




  const formatGenres = (s) => {
    if (!s) return "Unknown";
    if (Array.isArray(s.genres) && s.genres.length) return s.genres.map(g => getGenreDisplayLabel(g)).join(", ");
    return s.genre ? getGenreDisplayLabel(s.genre) : "Unknown";
  };

  // Use tour context
  const {
    run,
    stepIndex,
    handleTourCallback: contextHandleCallback,
    activeTour,
  } = useTourContext();

  // Only run tour on this page if it's the onboarding tour
  const shouldRunTourOnThisPage =
    activeTour === "onboarding" && window.location.pathname === "/stories";

  const handleTourCallback = (data) => {
    const { status, type } = data;

    // Tour ends here - mark as complete
    if (type === "tour:end" || status === "finished" || status === "skipped") {
      localStorage.setItem("tour_onboarding_completed", "true");
    }

    contextHandleCallback(data);
  };

  // 🔹 Fetch from /my-stories
  useEffect(() => {
    const fetchStories = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await api.get("/api/v1/story/my-stories", {
          params: { page: 1, limit: 100 },
        });

        const stories = res.data?.data?.stories || [];
        setAllStories(stories);

        // Use only STEP to classify generation progress
        const { inProgress, completed } = stories.reduce(
          (acc, story) => {
            // Still in creation flow (Q&A, template, title)
            if (story.step <= 4) {
              acc.inProgress.push(story);
              return acc;
            }

            // Step 5: Book generation running
            if (story.step === 5 && story.currentJob) {
              acc.inProgress.push(story);
              return acc;
            }

            // Step 6: Fully completed
            if (story.step === 6 && !story.currentJob) {
              acc.completed.push(story);
              return acc;
            }

            // Fallback safety
            acc.inProgress.push(story);
            return acc;
          },
          { inProgress: [], completed: [] }
        );

        setStoriesInProgress(inProgress);
        setCompletedStories(completed);
      } catch (err) {
        console.error("Error fetching stories:", err);
        setError(
          err.response?.data?.message || err.message || "Failed to load stories"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStories();
    fetchStories();
  }, []);

  // Pagination logic
  const totalInProgressPages = Math.ceil(storiesInProgress.length / ITEMS_PER_PAGE);
  const totalCompletedPages = Math.ceil(completedStories.length / ITEMS_PER_PAGE);

  const currentInProgressStories = storiesInProgress.slice(
    (inProgressPage - 1) * ITEMS_PER_PAGE,
    inProgressPage * ITEMS_PER_PAGE
  );

  const currentCompletedStories = completedStories.slice(
    (completedPage - 1) * ITEMS_PER_PAGE,
    completedPage * ITEMS_PER_PAGE
  );

  const handlePageChange = (type, newPage) => {
    if (type === 'inProgress') {
      if (newPage >= 1 && newPage <= totalInProgressPages) {
        setInProgressPage(newPage);
      }
    } else {
      if (newPage >= 1 && newPage <= totalCompletedPages) {
        setCompletedPage(newPage);
      }
    }
  };


  // resume route logic----------------
  const getResumeRoute = (story) => {
    const sid = story?._id;
    if (!sid) return "/generatestory";
    const eid = encryptId(sid);
    if (story.step === 0) return `/generatestory/${eid}`;
    if (story.step === 2) return `/questioner/${eid}`;
    if (story.step === 3) return `/templateselection/${eid}`;
    if (story.step === 4) return `/titlegenerator/${eid}`;

    // if failed during book generation
    if (story.step === 5 && story.status === "failed" && !story.currentJob) {
      return `/titlegenerator/${eid}`;
    }

    // Step 5: Book generation in progress
    if (story.step === 5 && story.currentJob) {
      return `/generatorPage/${eid}?jobId=${story.currentJob}`;
    }

    // Step 5 completed → flipbook
    if (story.step === 6 && !story.currentJob) {
      return `/flipbook/${eid}`;
    }

    return `/generatestory`;
  };

  // Handle Continue Button
  const handleContinue = (story) => {
    // If in questioner phase (step 2), load conversation into localStorage
    if (story.step === 2 && story.conversation && story.conversation.length > 0) {
      localStorage.setItem(
        'conversationData',
        JSON.stringify({
          storyId: story._id,
          conversation: story.conversation,
        })
      );
    }

    // Navigate to the correct step
    navigate(getResumeRoute(story));
  };

  const handleViewBook = (id) => {
    navigate(`/flipbook/${encryptId(id)}`);
  };

  // Delete Story Logic ----------------

  const handleDeleteStory = async () => {
    if (!storyToDelete?._id) return;
    setDelLoading(true);
    try {
      await api.delete(`/api/v1/story/archive/${storyToDelete._id}`);

      setStoriesInProgress(prev =>
        prev.filter(s => s._id !== storyToDelete._id)
      );
      setCompletedStories(prev =>
        prev.filter(s => s._id !== storyToDelete._id)
      );

      setShowDeleteModal(false);
      setStoryToDelete(null);
    } catch (err) {
      console.error("Delete failed", err);
      alert("Failed to delete story");
    } finally {
      setDelLoading(false);
    }
  };


  const handleDeleteClick = (story) => {
    setStoryToDelete(story);
    setShowDeleteModal(true);
  };


  // Rename Story Logic ----------------
  const handleRename = (story) => {
    setStoryToRename(story);
    setShowRenameModal(true);
  };

  // /--------------------------


  return (
    <div className="flex-1 bg-[#0b0b0d] min-h-screen p-4 sm:p-6 lg:p-8">
      {/* Joyride Tour Component */}
      <Joyride
        steps={storiesTourSteps}
        run={run && shouldRunTourOnThisPage}
        stepIndex={stepIndex}
        continuous
        showProgress
        showSkipButton
        callback={handleTourCallback}
        styles={tourStyles}
        locale={{
          back: 'Back',
          close: 'Close',
          last: 'Finish Tour',
          next: 'Next',
          skip: 'Skip Tour',
        }}
      />

      {/* Stories in Progress */}
      <div className="stories-in-progress-section mb-12">
        <div className="flex items-center justify-between mb-6 gap-2">
          <h2 className="text-xl sm:text-2xl font-bold text-white">Stories in Progress</h2>
          <button
            onClick={() => navigate("/cart")}
            className="flex items-center gap-2 px-3 py-2 sm:px-4 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/50 text-purple-300 rounded-lg transition-colors shrink-0"
            title="Go to Cart">
            <ShoppingCart size={18} />
          </button>
        </div>
        <div className="space-y-3">
          {storiesInProgress.length === 0 && (
            <p className="text-gray-400">No stories in progress right now.</p>
          )}

          {currentInProgressStories.map((story) => (
            <div
              key={story._id}
              className="bg-[#1c1c1e] rounded-lg p-3 sm:p-4 flex items-center justify-between gap-3 group hover:bg-[#23222a] transition-colors min-h-[64px] md:min-h-[72px] lg:min-h-[80px]"
            >
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-medium text-sm sm:text-base truncate">{story.title}</h3>
                <p className="text-purple-400 text-xs sm:text-sm truncate">{formatGenres(story)}</p>
                <p className="text-gray-500 text-xs mt-1">
                  Step {story.step} of 6
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleContinue(story)}
                  className="text-white bg-purple-600 hover:bg-purple-700 px-3 sm:px-4 py-1.5 rounded-lg flex items-center gap-1 sm:gap-2 transition-colors text-xs sm:text-sm whitespace-nowrap"
                >
                  Continue <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
                <StoryMenu
                  story={story}
                  openMenuId={openMenuId}
                  setOpenMenuId={setOpenMenuId}
                  onRename={handleRename}
                  onDelete={handleDeleteClick}
                />
              </div>
            </div>
          ))}

          {/* Pagination Controls for In Progress */}
          {totalInProgressPages > 1 && (
            <div className="flex justify-center items-center gap-4 mt-6">
              <button
                onClick={() => handlePageChange('inProgress', inProgressPage - 1)}
                disabled={inProgressPage === 1}
                className="px-3 py-1 rounded bg-purple-600/20 text-purple-300 disabled:opacity-50 hover:bg-purple-600/30 transition-colors"
              >
                Previous
              </button>
              <span className="text-gray-400 text-sm">
                Page {inProgressPage} of {totalInProgressPages}
              </span>
              <button
                onClick={() => handlePageChange('inProgress', inProgressPage + 1)}
                disabled={inProgressPage === totalInProgressPages}
                className="px-3 py-1 rounded bg-purple-600/20 text-purple-300 disabled:opacity-50 hover:bg-purple-600/30 transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {/* My Stories Section */}
      <div className="completed-stories-section">
        <div className="flex items-center justify-between mb-6 gap-2">
          <h2 className="text-xl sm:text-2xl font-bold text-white">My Stories</h2>
          <button
            onClick={navigateToGenerate}
            className="create-new-story-button bg-purple-600 hover:bg-purple-700 text-white px-4 sm:px-6 py-2 rounded-lg transition-colors text-sm sm:text-base whitespace-nowrap shrink-0"
          >
            <span className="hidden sm:inline">Generate Story</span>
            <span className="sm:hidden">+ New</span>
          </button>
        </div>

        {loading && (
          <p className="text-gray-400">Loading stories...</p>
        )}

        {error && (
          <p className="text-red-500 text-sm mb-4">{error}</p>
        )}

        {!loading && !error && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {currentCompletedStories.map((story) => (
                <div
                  key={story._id}
                  className="bg-[#1c1c1e] rounded-xl relative overflow-hidden hover:ring-2 hover:ring-purple-500/20 transition-all w-full"
                >
                  {/* Cover image from DB */}
                  <div className="w-full h-[200px] sm:h-[240px] md:h-[260px] lg:h-[320px] bg-purple-900/20">
                    <img
                      src={
                        story.coverImage?.s3Url ||
                        story.coverImage?.url ||
                        '/fallback-cover.jpg'
                      }
                      alt={story.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.src = '/fallback-cover.jpg';
                      }}
                    />
                  </div>

                  <div className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-white font-semibold mb-2">{story.title}</h3>
                      <StoryMenu
                        story={story}
                        openMenuId={openMenuId}
                        setOpenMenuId={setOpenMenuId}
                        onRename={handleRename}
                        onDelete={handleDeleteClick}
                      />
                    </div>
                    <div className="space-y-2">
                      <p className="text-gray-400 text-sm">Theme : {formatGenres(story)}</p>
                      <p className="text-gray-400 text-sm">
                        Story Length: {story.storyLength || `${story.numOfPages || 0} pages`}
                      </p>

                      {Array.isArray(story.characters) && story.characters.length > 0 && (
                        <div>
                          <p className="text-gray-400 text-sm mb-1">Characters :</p>
                          <div className="flex flex-wrap gap-2">
                            {story.characters.map((char, idx) => (
                              <span
                                key={idx}
                                className="bg-purple-500/10 text-purple-300 text-xs px-2 py-1 rounded-full"
                              >
                                {char}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {story.status && (
                        <p
                          className={`text-sm ${story.status === 'Ordered'
                              ? 'text-green-400'
                              : story.status === 'Dispatched'
                                ? 'text-blue-400'
                                : 'text-gray-400'
                            }`}
                        >
                          {story.status}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => handleViewBook(story._id)}
                      className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-lg py-2 mt-4 transition-colors text-sm md:text-base"
                    >
                      View Book
                    </button>
                  </div>
                </div>
              ))}

              {completedStories.length === 0 && (
                <p className="text-gray-400 col-span-full">
                  No stories yet. Generate your first story!
                </p>
              )}
            </div>

            {/* Pagination Controls for Completed Stories */}
            {totalCompletedPages > 1 && (
              <div className="flex justify-center items-center gap-4 mt-8">
                <button
                  onClick={() => handlePageChange('completed', completedPage - 1)}
                  disabled={completedPage === 1}
                  className="px-3 py-1 rounded bg-purple-600/20 text-purple-300 disabled:opacity-50 hover:bg-purple-600/30 transition-colors"
                >
                  Previous
                </button>
                <span className="text-gray-400 text-sm">
                  Page {completedPage} of {totalCompletedPages}
                </span>
                <button
                  onClick={() => handlePageChange('completed', completedPage + 1)}
                  disabled={completedPage === totalCompletedPages}
                  className="px-3 py-1 rounded bg-purple-600/20 text-purple-300 disabled:opacity-50 hover:bg-purple-600/30 transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>


      {/* // delete model////////////////////////////////////// */}

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4">
          <div className="bg-[#1c1c1e] rounded-xl p-5 sm:p-6 w-full max-w-sm">
            <h3 className="text-white text-lg font-semibold mb-3">
              Delete Story?
            </h3>

            <p className="text-gray-400 text-sm mb-6">
              Are you sure you want to delete story title:{" "}
              <span className="text-white font-medium">
                {storyToDelete?.title}
              </span>
              ? after this action cannot be undone.
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-gray-300"
              >
                Cancel
              </button>

              <button
                onClick={handleDeleteStory}
                className="px-4 py-2 bg-red-600 text-white rounded-lg"
                disabled={delLoading}
              >
                {delLoading ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

{/* // Rename Story Modal///////// */}
{/* {showRenameModal && storyToRename && (
  <RenameStoryModal
    story={storyToRename}
    onClose={() => {
      setShowRenameModal(false);
      setStoryToRename(null);
    }}
    onSuccess={(newTitle) => {
      setStoriesInProgress(prev =>
        prev.map(s =>
          s._id === storyToRename._id ? { ...s, title: newTitle } : s
        )
      );
      setCompletedStories(prev =>
        prev.map(s =>
          s._id === storyToRename._id ? { ...s, title: newTitle } : s
        )
      );
    }}
  />
)} */}

    </div>
  );
};

export default Stories;