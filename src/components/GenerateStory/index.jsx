import { useContext } from "react";
import { Send, Plus, Image, FileText } from "lucide-react";
import Joyride from 'react-joyride';
import { useTourContext } from '../../context/TourContext';
import { generateStoryTourSteps, tourStyles } from '../../config/tourSteps';
import { AppContext } from '../../context/AppContext';
import { ProgressStep1 } from '../helperComponents/Steps.jsx';
import BlurText from '../helperComponents/TextType';

// Face-angle guide images for character training
import facepose from '../../assets/images/face pose.jpeg';
import fullbody from '../../assets/images/full body pose.jpeg';
import leftbody from '../../assets/images/left body pose.jpeg';
import leftpose1 from '../../assets/images/left pose 1.jpeg';
import leftpose from '../../assets/images/left pose.jpeg';
import leftside from '../../assets/images/left side pose.jpeg';
import rightpose1 from '../../assets/images/right pose 1.jpeg';
import rightpose from '../../assets/images/right pose.jpeg';
import straightpose1 from '../../assets/images/straight pose 1.jpeg';
import straightpose from '../../assets/images/straight pose.jpeg'; 
// import imgStraight1 from '../../assets/images/straight1.png';

const FACE_ANGLE_EXAMPLES = [
  { src: facepose, label: 'Face Pose' },
  { src: straightpose1, label: 'Straight 1' },
  { src: leftpose1, label: 'Left 1' },
  { src: rightpose, label: 'Right' },
  { src: rightpose1, label: 'Right 1' },
  { src: fullbody, label: 'Full Body' },
  { src: straightpose, label: 'Straight' },
  { src: leftpose, label: 'Left' },
  { src: leftbody, label: 'Left Body' },
  { src: leftside, label: 'Left Side' },
];

// Local components and hooks
import useStoryForm from './useStoryForm';
import MessageBubble from './MessageBubble';
import ChipSelector from './ChipSelector';
import {
  STORY_QUESTIONS,
  GENRE_OPTIONS,
  PAGE_COUNT_OPTIONS,
  CHARACTER_COUNT_OPTIONS,
  getGenreDisplayLabel,
  getRelationshipContextData
} from './questionsData';
import SubscriptionErrorModal from '../helperComponents/SubscriptionErrorModal';

const GenerateStory = () => {
  const { navigateTo } = useContext(AppContext);

  // Get all state and handlers from custom hook
  const {
    messagesEndRef,
    inputRef,
    imageInputRef,
    fileInputRef,
    showUploadMenu,
    setShowUploadMenu,
    isCustomGenreProcessing,
    setIsCustomGenreProcessing,
    setTriggerUploadFromGenre,
    showIntro,
    showFirstQuestion,
    loading,
    storyLoading,
    msg,
    formData,
    setFormData,
    messages,
    userInput,
    setUserInput,
    currentStep,
    customGenres,
    extraQuestionIndex,
    extraAnswers,
    customTextInputs,
    setCustomTextInputs,
    selectedEmotions,
    tones,
    artStyles,
    trainedCharacters,
    addBotMessage,
    addUserMessage,
    getLoadingText,
    proceedAfterGenreSelection,
    handleGenreChipSelect,
    handlePageCountSelect,
    handleArtStyleSelect,
    handleWantHeroSelection,
    handleTrainedCharacterSelect,
    handleAddNewCharacter,
    handleWithoutMainCharacter,
    handleCharacterCountSelect,
    handleExtraQuestion,
    confirmEmotionSelection,
    handleSendMessage,
    handleCustomGenreUpload,
    handleCharacterImageUpload,
    handleTrainCharacterUpload,
    handleUploadCancel,
    handleKeyPress,
    revertToMessage,
    subscriptionError,
    setSubscriptionError,
  } = useStoryForm();

  // Tour context
  const {
    run,
    stepIndex,
    handleTourCallback: contextHandleCallback,
    activeTour
  } = useTourContext();

  const shouldRunTourOnThisPage = activeTour === 'onboarding' &&
    window.location.pathname === '/generatestory';

  const handleTourCallback = (data) => {
    const { status, type } = data;

    if (type === 'tour:end' || status === 'finished') {
      setTimeout(() => {
        navigateTo('/stories');
      }, 500);
    }

    contextHandleCallback(data);
  };

  // Get current extra question
  const getCurrentExtraQuestion = () => {
    if (!currentStep.startsWith("extra_")) return null;
    const questionId = currentStep.replace("extra_", "");
    return STORY_QUESTIONS.find(q => q.id === questionId);
  };

  const currentExtraQuestion = getCurrentExtraQuestion();

  return (
    <div className="w-full bg-black text-white flex flex-col" style={{ height: '100dvh', minHeight: '100dvh' }}>
      <Joyride
        steps={generateStoryTourSteps}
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
          last: 'Next Page',
          next: 'Next',
          skip: 'Skip Tour',
        }}
      />

      <ProgressStep1 />

      {/* Chat Interface */}
      <div className={`flex-1 flex flex-col items-center w-full transition-all duration-300 overflow-hidden`}>
        {/* Messages Container - Scrollable */}
        <div className="w-full max-w-4xl px-3 sm:px-12 flex-1 flex flex-col justify-start overflow-y-auto pt-4 sm:pt-8 pb-4 sm:pb-6 relative scroll-smooth">

          {/* Intro Text in Center */}
          {showIntro && (
            <div className="absolute top-[30%] sm:top-[35%] md:top-[40%] left-0 right-0 sm:left-4 sm:right-auto md:left-[10%] lg:left-[15%] flex justify-center sm:justify-start px-4 sm:px-0">
              <div className="max-w-[90%] sm:max-w-xl md:max-w-2xl lg:max-w-3xl">
                <BlurText
                  text="Create a book where your story lives."
                  delay={30}
                  className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold text-center sm:text-left leading-relaxed"
                  animateBy="words"
                  direction="top"
                />
              </div>
            </div>
          )}

          {/* Chat Messages */}
          {showFirstQuestion && (
            <div className="space-y-1 sm:space-y-2">
              {messages.map((message, index) => {
                // Find the previous bot question index for the revert button
                const handleRevert = () => {
                  // Find the closest previous bot message (question) before this message
                  let targetIndex = -1;
                  for (let i = index - 1; i >= 0; i--) {
                    if (messages[i].type === 'bot' && messages[i].step) {
                      targetIndex = i;
                      break;
                    }
                  }
                  if (targetIndex >= 0) {
                    revertToMessage(targetIndex);
                  }
                };

                // Only show revert if there's a previous bot question to go back to
                const hasPreviousQuestion = messages.slice(0, index).some(m => m.type === 'bot' && m.step);

                return (
                  <div key={index} data-message-index={index}>
                    <MessageBubble
                      message={message}
                      onRevert={hasPreviousQuestion ? handleRevert : null}
                    />
                  </div>
                );
              })}

              {/* Extra Questions UI with Chips - skip for textInputOnly questions */}
              {currentExtraQuestion && !currentExtraQuestion.textInputOnly && (
                <ChipSelector
                  title={currentExtraQuestion.multiSelect ? "(you can select up to 2)" : null}
                  options={
                    currentExtraQuestion.dynamicOptions
                      ? formData.characterDetails.map(c => c.name)
                      : currentExtraQuestion.conditionalOptionsKey
                        ? getRelationshipContextData(
                            extraAnswers[currentExtraQuestion.conditionalOptionsKey]
                          ).options
                        : currentExtraQuestion.id === "desiredEmotions" && tones.length > 0
                          ? tones
                          : currentExtraQuestion.options
                  }
                  selected={
                    currentExtraQuestion.multiSelect
                      ? selectedEmotions
                      : extraAnswers[currentExtraQuestion.id]
                  }
                  onSelect={(option) => handleExtraQuestion(currentExtraQuestion.id, option)}
                  multiSelect={currentExtraQuestion.multiSelect}
                  showCustomHint={currentExtraQuestion.hasCustomInput}
                  followUp={currentExtraQuestion.followUp}
                  confirmButton={
                    currentExtraQuestion.multiSelect && selectedEmotions.length > 0
                      ? {
                        label: `Confirm (${selectedEmotions.length} selected)`,
                        onClick: confirmEmotionSelection
                      }
                      : null
                  }
                />
              )}

              {/* Genre Selection Chips */}
              {currentStep === "genre" && !isCustomGenreProcessing && (
                <div className="inline-block bg-purple-900/20 border border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.10)] rounded-xl px-3 py-3 sm:px-4 sm:py-4 w-full max-w-2xl">
                  <span className="text-xs sm:text-sm text-gray-500 italic mb-2 sm:mb-3 block">
                    Every story has its own world… (pick up to 2)
                  </span>

                  {/* Standard Genre Chips */}
                  <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-3">
                    {GENRE_OPTIONS.map((genre) => {
                      const isSelected = (formData.genres || []).includes(genre);
                      return (
                        <button
                          key={genre}
                          onClick={() => handleGenreChipSelect(genre)}
                          className={`
                            px-3 py-1.5 sm:px-4 sm:py-2
                            rounded-full
                            text-xs sm:text-sm
                            font-medium
                            transition-all
                            duration-200
                            border
                            ${isSelected
                              ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-500/30'
                              : 'bg-gray-800/50 border-gray-700 text-gray-300 hover:bg-gray-700 hover:border-purple-500 hover:text-white'
                            }
                          `}
                        >
                          {getGenreDisplayLabel(genre)}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Genre Section */}
                  <div className="border-t border-gray-700 pt-2 sm:pt-3 mt-2">
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {/* Learned Custom Genre Chips */}
                      {customGenres.map((customGenre) => {
                        const isSelected = (formData.genres || []).includes(customGenre);
                        return (
                          <button
                            key={customGenre}
                            onClick={() => handleGenreChipSelect(customGenre)}
                            className={`
                              px-3 py-1.5 sm:px-4 sm:py-2
                              rounded-full
                              text-xs sm:text-sm
                              font-medium
                              transition-all
                              duration-200
                              border
                              ${isSelected
                                ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-500/30'
                                : 'bg-gradient-to-r from-purple-900/50 to-indigo-900/50 border-purple-700/50 text-purple-300 hover:border-purple-500 hover:text-white'
                              }
                            `}
                          >
                            🧠 {customGenre}
                          </button>
                        );
                      })}

                      {/* Add New Custom Genre Button */}
                      <button
                        onClick={() => {
                          const existing = formData.genres || [];
                          const existingHasStatic = existing.some(g => !customGenres.includes(g));
                          if (existing.length > 0 && existingHasStatic) {
                            addBotMessage("⚠️ Cannot mix custom and standard themes.");
                            return;
                          }
                          addUserMessage("Custom Theme");
                          addBotMessage("Upload documents to teach a custom writing style.");
                          setShowUploadMenu(true);
                          setTriggerUploadFromGenre(true);
                          setIsCustomGenreProcessing(true);
                        }}
                        className="
                          px-3 py-1.5 sm:px-4 sm:py-2
                          rounded-full
                          text-xs sm:text-sm
                          font-medium
                          transition-all
                          duration-200
                          border
                          border-dashed
                          border-gray-600
                          text-gray-400
                          hover:border-purple-500
                          hover:text-purple-300
                          hover:bg-purple-900/20
                          flex items-center gap-1
                        "
                      >
                        Something else? Tell us…
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Genre Continue Button */}
              {currentStep === "genre" && (formData.genres || []).length === 1 && (
                <div className="mt-2 sm:mt-3 w-full max-w-md">
                  <button
                    onClick={() => proceedAfterGenreSelection(formData.genres)}
                    className="
                      w-full
                      bg-purple-600 hover:bg-purple-700
                      text-white
                      py-2 rounded-lg
                      transition
                      text-xs sm:text-sm
                    "
                  >
                    Continue with 1 Theme
                  </button>
                </div>
              )}

              {/* Page Length Chips */}
              {currentStep === "length" && (
                <div className="inline-block bg-purple-900/20 border border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.10)] rounded-xl px-3 py-3 sm:px-4 sm:py-4 w-full max-w-lg">

                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {PAGE_COUNT_OPTIONS.map((pageCount) => (
                      <button
                        key={pageCount}
                        onClick={() => handlePageCountSelect(pageCount)}
                        className={`
                          px-4 py-2 sm:px-6 sm:py-3
                          rounded-full
                          text-xs sm:text-sm
                          font-medium
                          transition-all
                          duration-200
                          border
                          ${formData.length === pageCount.toString()
                            ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-500/30'
                            : 'bg-gray-800/50 border-gray-700 text-gray-300 hover:bg-gray-700 hover:border-purple-500 hover:text-white'
                          }
                        `}
                      >
                        {pageCount}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Number of Characters Chips */}
              {currentStep === "numCharacters" && (
                <div className="inline-block bg-purple-900/20 border border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.10)] rounded-xl px-3 py-3 sm:px-4 sm:py-4 w-full max-w-lg">

                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {CHARACTER_COUNT_OPTIONS.map((charCount) => (
                      <button
                        key={charCount}
                        onClick={() => handleCharacterCountSelect(charCount)}
                        className={`
                          px-4 py-2 sm:px-6 sm:py-3
                          rounded-full
                          text-xs sm:text-sm
                          font-medium
                          transition-all
                          duration-200
                          border
                          ${formData.numCharacters === charCount.toString()
                            ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-500/30'
                            : 'bg-gray-800/50 border-gray-700 text-gray-300 hover:bg-gray-700 hover:border-purple-500 hover:text-white'
                          }
                        `}
                      >
                        {charCount}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Want Hero Character - YES/NO */}
              {currentStep === "wantHeroCharacter" && (
                <div className="inline-block bg-purple-900/20 border border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.10)] rounded-xl px-3 py-3 sm:px-4 sm:py-4 w-full max-w-lg">

                  <div className="flex flex-wrap gap-2 sm:gap-3">
                    <button
                      onClick={() => handleWantHeroSelection("Yes")}
                      className="px-6 py-2 sm:px-8 sm:py-3 rounded-full text-sm font-medium transition-all duration-200 border bg-purple-600/20 border-purple-500 text-purple-400 hover:bg-purple-600 hover:text-white"
                    >
                      ✓ Yes
                    </button>
                    <button
                      onClick={() => handleWantHeroSelection("No")}
                      className="px-6 py-2 sm:px-8 sm:py-3 rounded-full text-sm font-medium transition-all duration-200 border bg-gray-800/50 border-gray-700 text-gray-300 hover:bg-gray-700 hover:border-purple-500 hover:text-white"
                    >
                      ✗ No
                    </button>
                  </div>
                </div>
              )}

              {/* Select Trained Character */}
              {currentStep === "selectTrainedCharacter" && (
                <div className="inline-block bg-purple-900/20 border border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.10)] rounded-xl px-3 py-3 sm:px-4 sm:py-4 w-full max-w-2xl">
                  {trainedCharacters.length === 0 ? (
                    <>
                      <p className="text-xs sm:text-sm font-semibold text-gray-200 mb-2 sm:mb-3">
                        You haven't trained any character yet.
                      </p>
                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        <button
                          onClick={handleAddNewCharacter}
                          className="px-6 py-2 sm:px-8 sm:py-3 rounded-full text-sm font-medium transition-all duration-200 border bg-purple-600 border-purple-500 text-white hover:bg-purple-700"
                        >
                          🎓 Train New Character
                        </button>
                        <button
                          onClick={handleWithoutMainCharacter}
                          className="px-6 py-2 sm:px-8 sm:py-3 rounded-full text-sm font-medium transition-all duration-200 border bg-red-300 border-red-200 text-white hover:bg-red-400"
                        >
                          Skip Main-Character
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-xs sm:text-sm font-semibold text-gray-200 mb-2 sm:mb-3">
                        You have already trained these characters. Select one or add a new character.
                      </p>
                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        {trainedCharacters.map((char) => {
                          const charName = char.trigger_word || `Character ${char.character_id}`;
                          return (
                            <button
                              key={char.character_id}
                              onClick={() => handleTrainedCharacterSelect(char)}
                              className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 border bg-gray-800/50 border-gray-700 text-gray-300 hover:bg-purple-600 hover:border-purple-500 hover:text-white"
                            >
                              {charName}
                            </button>
                          );
                        })}
                        <button
                          onClick={handleAddNewCharacter}
                          className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 border border-dashed border-purple-600 text-purple-400 hover:border-purple-500 hover:text-purple-300 hover:bg-purple-900/20 flex items-center gap-1"
                        >
                          <span>+</span> Add New
                        </button>
                        <button
                          onClick={handleWithoutMainCharacter}
                          className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 border border-dashed border-red-600 text-red-400 hover:border-red-500 hover:text-red-300 hover:bg-red-900/20 flex items-center gap-1"
                        >
                          Skip Main-Character
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Loading tag lines */}
              {storyLoading && (
                <p className="text-purple-500 mb-10">{getLoadingText()}</p>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area - matches responsive sidebar width */}
        {/* Input Area - sticky to stay above keyboard on mobile */}
        <div className="sticky bottom-0 w-full bg-black/90 backdrop-blur-sm py-3 sm:py-4 md:py-5 px-2 sm:px-3 md:px-4 z-30 border-t border-gray-800/50">
          <div className="max-w-3xl mx-auto">

            {/* Character Training Image Guide */}
                  {currentStep === "trainCharacterImages" && (
                    <div className="mb-3 ml-auto w-1/2 bg-purple-950/30 border border-purple-500/30 rounded-xl p-3">
                    <p className="text-xs text-purple-300 font-semibold mb-2">
                      📸 Upload images covering these face angles for best results:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {FACE_ANGLE_EXAMPLES.map(({ src, label }) => (
                      <div key={label} className="flex flex-col items-center gap-1">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden border border-purple-500/40 bg-gray-900">
                        <img
                          src={src}
                          alt={label}
                          className="w-full h-full object-contain bg-white"
                        />
                        </div>
                        <span className="text-[10px] text-gray-400">{label}</span>
                      </div>
                      ))}
                    </div>
                    </div>
                  )}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onCancel={() => handleUploadCancel('image')}
              onChange={(e) => {
                if (!e.target.files || e.target.files.length === 0) {
                  handleUploadCancel('image');
                  return;
                }
                setShowUploadMenu(false);
                setIsCustomGenreProcessing(false);

                if (currentStep === "characterImages") {
                  handleCharacterImageUpload(e.target.files);
                } else if (currentStep === "trainCharacterImages") {
                  handleTrainCharacterUpload(e.target.files);
                } else {
                  setIsCustomGenreProcessing(true);
                  handleCustomGenreUpload(e.target.files);
                }

                e.target.value = null;
              }}
            />

            {/* Hidden File Input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onCancel={() => handleUploadCancel('file')}
              onChange={(e) => {
                if (!e.target.files || e.target.files.length === 0) {
                  handleUploadCancel('file');
                  return;
                }
                setShowUploadMenu(false);
                setIsCustomGenreProcessing(true);
                handleCustomGenreUpload(e.target.files);
                e.target.value = null;
              }}
            />

            <div className="relative mx-0 sm:-mx-[6%]">
              {/* Plus Button */}
              <button
                type="button"
                onClick={() => setShowUploadMenu(prev => !prev)}
                className="
                  absolute left-2 sm:left-4 top-1/2 -translate-y-1/2
                  text-gray-400
                  hover:text-purple-400
                  transition
                  z-10
                "
                title="Upload"
              >
                <Plus size={20} className="sm:w-[22px] sm:h-[22px]" />
              </button>

              {/* Upload Menu */}
              {showUploadMenu && (
                <div className="
                  absolute bottom-14 left-2
                  bg-[#020617]
                  border border-gray-800
                  rounded-xl
                  shadow-lg
                  w-44
                  z-50
                  overflow-hidden
                ">
                  <button
                    onClick={() => imageInputRef.current?.click()}
                    className="
                      flex items-center gap-3
                      px-4 py-3
                      w-full
                      text-sm
                      text-gray-200
                      hover:bg-gray-800
                    "
                  >
                    <Image size={16} />
                    Upload Image
                  </button>
                </div>
              )}

              {/* Text Input - Auto-expanding textarea */}
              <textarea
                ref={inputRef}
                placeholder={loading ? "Processing..." : "Type here..."}
                className="
                  w-full
                  bg-[#0f172a]
                  text-white
                  placeholder-gray-400
                  text-sm sm:text-base
                  px-4 pr-10 pl-10 py-2.5
                  sm:px-5 sm:pr-12 sm:pl-12 sm:py-3
                  rounded-2xl
                  border-2 border-purple-600
                  focus:outline-none
                  focus:ring-2 focus:ring-purple-600/40
                  transition
                  resize-none
                  min-h-[44px] sm:min-h-[48px]
                  max-h-[150px]
                "
                style={{ overflowY: userInput.split('\n').length > 4 ? 'auto' : 'hidden' }}
                onFocus={() => {
                  // Scroll input into view when keyboard opens on mobile
                  setTimeout(() => {
                    inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
                  }, 300);
                }}
                rows={1}
                value={userInput}
                onChange={(e) => {
                  setUserInput(e.target.value);
                  // Auto-resize
                  e.target.style.height = 'auto';
                  e.target.style.height = Math.min(e.target.scrollHeight, 150) + 'px';
                  // Scroll messages to bottom when input grows
                  messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
                }}
                onKeyDown={(e) => {
                  // Submit on Enter (without Shift)
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                    // Reset height after sending
                    e.target.style.height = 'auto';
                  }
                }}
                disabled={loading}
              />

              {/* Send Button */}
              <button
                onClick={handleSendMessage}
                disabled={loading || !userInput.trim()}
                className="
                  absolute right-2 sm:right-4 top-1/2 -translate-y-1/2
                  text-gray-400
                  hover:text-purple-400
                  transition
                  disabled:opacity-30
                  disabled:cursor-not-allowed
                "
                title="Send message"
              >
                <Send size={20} className="sm:w-[22px] sm:h-[22px]" />
              </button>
            </div>

            {msg && (
              <div className="mt-2 p-2 bg-red-900/50 border border-red-700 rounded-lg">
                <p className="text-red-300 text-xs">{msg}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subscription Error Modal */}
      <SubscriptionErrorModal
        open={!!subscriptionError}
        onClose={() => setSubscriptionError(null)}
        message={subscriptionError?.message}
        subscriptionState={subscriptionError?.subscriptionState}
        returnTo={subscriptionError?.returnTo}
      />
    </div>
  );
};

export default GenerateStory;
