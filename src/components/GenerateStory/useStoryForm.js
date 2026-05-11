import { useState, useEffect, useRef, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/axiosInstance';
import { AppContext } from '../../context/AppContext';
import { 
  STORY_QUESTIONS, 
  STEP_FLOW,
  INITIAL_FORM_DATA, 
  LOADING_MESSAGES, 
  getNextQuestion,
  getNextStep,
  isExtraQuestion,
  formatStepName,
  getQuestionById,
  getStepPrompt,
  getRelationshipContextData,
  getEmotionQuestion,
  getGenreDisplayLabel
} from './questionsData';
import { decryptId, encryptId } from '../../utils/cryptoHelpers';

/**
 * Custom Hook for Story Form State Management
 * Contains all state and handlers for the story generation flow
 */
const CONFIRM_QUESTION_TEXT = "Is this correct? (Type 'yes' to proceed or 'no' to make changes)";
const STORY_DIRECTION_QUESTION_TEXT = "How would you like to continue? (Type 1 or 2)";

const useStoryForm = () => {
  const { navigateTo, userData, fetchUsageLeft } = useContext(AppContext);
  const { storyId: encryptedParamStoryId } = useParams();
  const paramStoryId = encryptedParamStoryId ? decryptId(encryptedParamStoryId) : undefined;
  
  // Refs
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);

  // UI State
  const [showUploadMenu, setShowUploadMenu] = useState(false);
  const [triggerUploadFromGenre, setTriggerUploadFromGenre] = useState(false);
  const [isCustomGenreProcessing, setIsCustomGenreProcessing] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [showFirstQuestion, setShowFirstQuestion] = useState(false);
  const [loading, setLoading] = useState(false);
  const [storyLoading, setStoryLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [loadingPhase, setLoadingPhase] = useState(0);

  // Form State
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [messages, setMessages] = useState([]);
  const [userInput, setUserInput] = useState("");
  const [currentStep, setCurrentStep] = useState("");
  const [currentCharacter, setCurrentCharacter] = useState(null);
  const [customGenres, setCustomGenres] = useState([]);

  // Tones and Art Styles from API
  const [tones, setTones] = useState([]);
  const [artStyles, setArtStyles] = useState([]);



  // Story ID (set after first question)
  const [storyId, setStoryId] = useState(null);
  const storyIdRef = useRef(null); // Ref for immediate access in async closures

  // Edit mode flag (when user says 'no' at confirmation)
  const [isEditing, setIsEditing] = useState(false);

  // Extra Questions State
  const [extraQuestionIndex, setExtraQuestionIndex] = useState(0);
  const [extraAnswers, setExtraAnswers] = useState({});
  const [customTextInputs, setCustomTextInputs] = useState({});
  const [selectedEmotions, setSelectedEmotions] = useState([]);

  // Subscription error modal state
  const [subscriptionError, setSubscriptionError] = useState(null);

  // Message Helpers
  const addBotMessage = (text, step = null) => {
    setMessages(prev => [...prev, {
      type: "bot",
      text,
      step: step || null, // Track which step this question belongs to
      timestamp: new Date()
    }]);
  };

  const addUserMessage = (text) => {
    setMessages(prev => [...prev, {
      type: "user",
      text,
      timestamp: new Date()
    }]);
  };

  // Revert to a previous bot question - truncates messages and restores step
  const revertToMessage = (messageIndex) => {
    // Find the previous bot message with a step (question) before or at this index
    let targetIndex = -1;
    for (let i = messageIndex; i >= 0; i--) {
      if (messages[i].type === 'bot' && messages[i].step) {
        targetIndex = i;
        break;
      }
    }
    // If not found going backward from messageIndex, try previous messages
    if (targetIndex === -1) {
      for (let i = messageIndex - 1; i >= 0; i--) {
        if (messages[i].type === 'bot') {
          targetIndex = i;
          break;
        }
      }
    }
    if (targetIndex < 0) return;

    const targetMessage = messages[targetIndex];
    const stepToRestore = targetMessage.step;

    // Truncate messages to include only up to the target question
    setMessages(prev => prev.slice(0, targetIndex + 1));

    // Restore the step
    if (stepToRestore) {
      setCurrentStep(stepToRestore);
      // If it's an extra question, also restore the extraQuestionIndex
      if (stepToRestore.startsWith('extra_')) {
        const questionId = stepToRestore.replace('extra_', '');
        setExtraQuestionIndex(STORY_QUESTIONS.findIndex(q => q.id === questionId));
      }
    }
  };

  // ================== STEP_FLOW Navigation Functions ==================
  
  // Navigate to next step in STEP_FLOW
  // extraAnswersOverride: optional object to merge with extraAnswers (for cases where
  //   setExtraAnswers hasn't flushed yet, e.g., storyAbout → relationshipContext)
  const goToNextStep = (extraAnswersOverride = null) => {
    const nextStep = getNextStep(currentStep);
    if (!nextStep) {
      console.warn("No next step found for:", currentStep);
      return;
    }
    
    // Get the prompt for the next step (works for both questions and regular steps)
    let prompt = getStepPrompt(nextStep);
    
    // Merge override with current extraAnswers for dynamic lookups
    const mergedAnswers = extraAnswersOverride 
      ? { ...extraAnswers, ...extraAnswersOverride } 
      : extraAnswers;
    
    // Check if next step is an extra question (needs extra_ prefix)
    if (isExtraQuestion(nextStep)) {
      const questionDef = getQuestionById(nextStep);
      const fullStep = `extra_${nextStep}`;
      
      // Handle dynamic question text (e.g., relationshipContext depends on storyAbout answer)
      if (questionDef?.dynamicQuestion && questionDef?.conditionalOptionsKey) {
        const contextAnswer = mergedAnswers[questionDef.conditionalOptionsKey];
        if (contextAnswer) {
          const contextData = getRelationshipContextData(contextAnswer);
          prompt = contextData.question;
        }
      }

      // Handle dynamic emotion question (you vs them based on storyAbout)
      if (questionDef?.dynamicQuestion && questionDef?.conditionalQuestionKey === 'storyAbout') {
        const storyAboutAnswer = mergedAnswers['storyAbout'];
        prompt = getEmotionQuestion(storyAboutAnswer);
      }
      
      setTimeout(() => {
        if (prompt) addBotMessage(prompt, fullStep);
        setExtraQuestionIndex(STORY_QUESTIONS.findIndex(q => q.id === nextStep));
        setCurrentStep(fullStep);
      }, 500);
      return;
    }
    
    // Regular step - show prompt if defined
    setTimeout(() => {
      if (prompt) addBotMessage(prompt, nextStep);
      setCurrentStep(nextStep);
    }, 500);
  };
  
  // Navigate to a specific step (for conditional jumps)
  const goToStep = (targetStep, withMessage = null) => {
    if (withMessage) {
      addBotMessage(withMessage);
    }
    
    // Check if target step is an extra question
    if (isExtraQuestion(targetStep)) {
      const question = getQuestionById(targetStep);
      const fullStep = `extra_${targetStep}`;
      if (question) {
        setTimeout(() => {
          addBotMessage(question.question, fullStep);
          setExtraQuestionIndex(STORY_QUESTIONS.findIndex(q => q.id === targetStep));
          setCurrentStep(fullStep);
        }, 500);
        return;
      }
    }
    
    // Regular step
    setTimeout(() => {
      setCurrentStep(targetStep);
    }, 500);
  };

  // ================== Progressive Story API Functions ==================
  
  // Questions that should be saved to conversation array
  const CONVERSATION_QUESTIONS = ['storyAbout', 'relationshipContext', 'desiredEmotions', 'selectTrainedCharacter', 'unforgettableMoment1', 'unforgettableMoment2'];
  
  // Map questionId to story field names
  const FIELD_MAPPING = {
    genre: 'genres',
    artStyle: 'artStyle',
    length: 'numOfPages',
    numCharacters: 'numCharacters',
    characterName: 'characterDetails',
    desiredEmotions: 'tone' // Map desiredEmotions to tone field
  };
  
  // Initialize story (on first question)
  const initStoryAPI = async (question, answer, questionId) => {
    try {
      const response = await api.post('/api/v1/story/init', {
        question,
        answer,
        questionId
      });
      if (response.data.success) {
        const newStoryId = response.data.storyId;
        setStoryId(newStoryId);
        storyIdRef.current = newStoryId; // Update ref immediately
        // console.log('Story initialized:', response.data.storyId);
        // Update URL without reloading
        window.history.replaceState(null, '', `/generatestory/${encryptId(newStoryId)}`);
        return newStoryId;
      }
    } catch (error) {
      console.error('Failed to init story:', error);
    }
    return null;
  };

  // Helper: wait for storyIdRef to be set (handles async init race)
  const getStoryId = (maxWaitMs = 5000) => {
    return new Promise((resolve) => {
      if (storyIdRef.current) {
        resolve(storyIdRef.current);
        return;
      }
      const start = Date.now();
      const interval = setInterval(() => {
        if (storyIdRef.current) {
          clearInterval(interval);
          resolve(storyIdRef.current);
        } else if (Date.now() - start > maxWaitMs) {
          clearInterval(interval);
          resolve(null);
        }
      }, 100);
    });
  };
  
  // Update conversation (for specific question types)
  const updateConversationAPI = async (question, answer, questionId) => {
    const currentStoryId = storyIdRef.current || await getStoryId();
    if (!currentStoryId) {
      console.warn('No storyId available for updateConversation');
      return;
    }
    try {
      await api.post(`/api/v1/story/${currentStoryId}/conversation`, {
        question,
        answer,
        questionId
      });
    } catch (error) {
      console.error('Failed to update conversation:', error);
    }
  };
  
  // Update story field (for genres, artStyle, etc.)
  const updateFieldAPI = async (field, value) => {
    const currentStoryId = storyIdRef.current || await getStoryId();
    if (!currentStoryId) {
      console.warn('No storyId available for updateField');
      return;
    }
    try {
      await api.patch(`/api/v1/story/${currentStoryId}/field`, {
        field,
        value
      });
    } catch (error) {
      console.error('Failed to update field:', error);
    }
  };

  // Update firstPageConversation (saves every Q&A for full resume)
  const updateFirstPageConversationAPI = async (question, answer, questionId) => {
    const currentStoryId = storyIdRef.current || await getStoryId();
    if (!currentStoryId) return;
    try {
      await api.post(`/api/v1/story/${currentStoryId}/first-page-conversation`, {
        question,
        answer,
        questionId
      });
    } catch (error) {
      console.error('Failed to update first page conversation:', error);
    }
  };
  
  // Handle API call based on question type
  const saveQuestionAnswer = async (questionId, question, answer) => {
    // First question - initialize story
    if (questionId === 'storyAbout' && !storyIdRef.current) {
      return await initStoryAPI(question, answer, questionId);
    }
    
    // Conversation questions
    if (CONVERSATION_QUESTIONS.includes(questionId)) {
      await updateConversationAPI(question, answer, questionId);
    }
    
    // Field updates
    const fieldName = FIELD_MAPPING[questionId];
    if (fieldName) {
      await updateFieldAPI(fieldName, answer);
    }

    // Save to firstPageConversation (every question)
    await updateFirstPageConversationAPI(question, answer, questionId);
    
    return storyIdRef.current;
  };

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-scroll when upload menu opens
  useEffect(() => {
    if (showUploadMenu) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [showUploadMenu]);

  // Auto-scroll when selections change (for confirm button visibility)
  useEffect(() => {
    if (selectedEmotions.length > 0) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [selectedEmotions]);

  // Focus input when step changes
  useEffect(() => {
    inputRef.current?.focus();
  }, [currentStep]);

  // Fetch custom genres
  useEffect(() => {
    if (!userData) return;

    const fetchCustomGenres = async () => {
      try {
        const res = await api.get("/api/v1/story/custom-genres");
        setCustomGenres(res.data.data?.genres || []);
      } catch (e) {
        console.debug("No custom themes available", e?.message || "");
      }
    };
    fetchCustomGenres();
  }, [userData]);

  // Fetch tones and art styles
  useEffect(() => {
    const fetchStyles = async () => {
      try {
        const [tonesRes, artRes] = await Promise.all([
          api.get("/api/v1/writing-style/tones"),
          api.get("/api/v1/writing-style/art-styles")
        ]);

        setTones(tonesRes.data.data?.tones || []);
        setArtStyles(artRes.data.data?.art_styles || []);
      } catch (err) {
        console.error("Failed to load tones/art styles", err);
      }
    };

    fetchStyles();
  }, []);



  // Auto-open file picker for custom genre with cancel detection
  useEffect(() => {
    if (triggerUploadFromGenre) {
      const fileInput = fileInputRef.current;
      if (!fileInput) return;

      // Track if file was selected
      let fileSelected = false;

      const handleChange = () => {
        fileSelected = true;
      };

      const handleFocus = () => {
        // Small delay to allow onChange to fire first if file was selected
        setTimeout(() => {
          if (!fileSelected && triggerUploadFromGenre) {
            // User cancelled the file picker
            setIsCustomGenreProcessing(false);
            setTriggerUploadFromGenre(false);
            setShowUploadMenu(false);
            addBotMessage("Upload cancelled. Please select a theme or try uploading again.");
            setCurrentStep("genre");
          }
        }, 300);
      };

      fileInput.addEventListener('change', handleChange);
      window.addEventListener('focus', handleFocus);

      // Open the file picker
      fileInput.click();

      return () => {
        fileInput.removeEventListener('change', handleChange);
        window.removeEventListener('focus', handleFocus);
      };
    }
  }, [triggerUploadFromGenre]);

  // Track whether story restoration is pending/in-progress
  const [isRestoringStory, setIsRestoringStory] = useState(false);
  const restoredRef = useRef(false);

  // Hide intro after 3 seconds and start flow or resume
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowIntro(false);
      setShowFirstQuestion(true);
      
      // If we have a storyId from params, state restoration will handle the step
      // Only start fresh if NO storyId AND not currently restoring
      if (!paramStoryId && !isRestoringStory) {
          // Start with the first step in STEP_FLOW
          const firstStepId = STEP_FLOW[0];
          const firstQuestion = getQuestionById(firstStepId);
          const userName = userData?.name || 'there';
          
          if (firstQuestion) {
            // It's an extra question — show greeting + question
            const fullStep = `extra_${firstStepId}`;
            const greetingMessages = [
              {
                type: "bot",
                text: `Hi ${userName} 👋`,
                step: null,
                timestamp: new Date()
              },
              {
                type: "bot",
                text: firstQuestion.question,
                step: fullStep,
                timestamp: new Date(Date.now() + 1)
              }
            ];
            setMessages(greetingMessages);
            setCurrentStep(fullStep);
            setExtraQuestionIndex(STORY_QUESTIONS.findIndex(q => q.id === firstStepId));
          } else {
            // It's a regular step
            setMessages([{
              type: "bot",
              text: `Hi ${userName} 👋`,
              step: null,
              timestamp: new Date()
            }]);
            setCurrentStep(firstStepId);
          }
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [paramStoryId, isRestoringStory]);


  useEffect(() => {
    if (paramStoryId) {
      setStoryId(paramStoryId);
      storyIdRef.current = paramStoryId; // Keep ref in sync
      // Avoid double processing if already restored for this storyId
      if (restoredRef.current === paramStoryId) return;

      const fetchStory = async () => {
        try {
          setIsRestoringStory(true);
          setLoading(true);
          const res = await api.get(`/api/v1/story/${paramStoryId}`);
          if (res.data.success) {
            const story = res.data.data.story;
            restoreStateFromStory(story);
            restoredRef.current = paramStoryId;
            // Ensure intro is hidden and first question shown after restore
            setShowIntro(false);
            setShowFirstQuestion(true);
          }
        } catch (error) {
          console.error("Failed to fetch story:", error);
          if (error.response?.status === 404) {
             addBotMessage("Story not found. Starting a new story.");
             setTimeout(() => {
                 window.history.replaceState(null, '', '/generatestory');
                 setStoryId(null);
             }, 2000);
          }
        } finally {
          setLoading(false);
          setIsRestoringStory(false);
        }
      };
      
      if (userData) { // Ensure auth headers are ready
          fetchStory();
      }
    }
  }, [paramStoryId, userData]);

  const restoreStateFromStory = (story) => {
      const restoredFormData = {
          ...INITIAL_FORM_DATA,
          genres: story.genres || [],
          artStyle: story.artStyle || "",
          // length: (story.numOfPages || "15").toString(),
          numCharacters: (story.numCharacters || "2").toString(),
          characterDetails: story.characterDetails || [],
          mainCharacter: story.mainCharacter,
          selectedHeroCharacter: story.mainCharacter,
          trainingCharacterName: story.characterDetails && story.characterDetails.length > 0 ? story.characterDetails[0].name : "",
      };

      // 1. Restore Form Data
      setFormData(prev => ({
          ...prev,
          ...restoredFormData,
          // Add other fields as necessary
      }));

      // 2. Restore Conversation (prefer firstPageConversation for full history)
      const restoredMessages = [];
      const fpConv = story.firstPageConversation || [];
      const conv = fpConv.length > 0 ? fpConv : (story.conversation || []);
      if (conv.length > 0) {
          conv.forEach(item => {
              if (item.question) {
                // Determine step from questionId for proper UI restoration
                let step = null;
                if (item.questionId) {
                  step = isExtraQuestion(item.questionId) ? `extra_${item.questionId}` : item.questionId;
                }
                restoredMessages.push({ type: 'bot', text: item.question, step, timestamp: new Date() });
              }
              if (item.answer) restoredMessages.push({ type: 'user', text: item.answer, timestamp: new Date() });
          });
      }
      setMessages(restoredMessages); 

      // 3. Determine Current Step
      let nextStepStr = STEP_FLOW[0];
      let found = false;

      // Merge both conversation arrays for completion checks
      const allConv = [
          ...(story.conversation || []),
          ...(story.firstPageConversation || [])
      ];
      const confirmAnswer = allConv.find(
        c => c.question && c.question.includes('Is this correct?')
      )?.answer?.trim()?.toLowerCase();
      const storyDirectionAnswer = allConv.find(
        c => c.question && c.question.includes('How would you like to continue?')
      )?.answer?.trim();

      // Restore extra answers needed later in gist composition (option 2 flow)
      const restoredExtraAnswers = {};
      const moment1Answer = allConv.find(
        c => c.question && c.question.includes('unforgettable moments')
      )?.answer;
      const moment2Answer = allConv.find(
        c => c.question && c.question.includes('One more will help')
      )?.answer;

      if (moment1Answer) {
        restoredExtraAnswers.unforgettableMoment1 = { custom: moment1Answer };
      }
      if (moment2Answer) {
        restoredExtraAnswers.unforgettableMoment2 = { custom: moment2Answer };
      }
      if (Object.keys(restoredExtraAnswers).length > 0) {
        setExtraAnswers(prev => ({ ...prev, ...restoredExtraAnswers }));
      }

      // Iterate STEP_FLOW to find first incomplete step
      for (const step of STEP_FLOW) {
          let isComplete = false;

          // Define completion logic for each step
          switch (step) {
              case 'storyAbout':
                   isComplete = allConv.some(c => c.question && (c.question.includes('Whose story are we crafting') || c.question.includes('Who is this story about')));
                   if (isComplete) {
                        // Restore storyAbout answer for conditional options on relationshipContext
                        const storyAboutAnswer = allConv.find(c => c.question && (c.question.includes('Whose story are we crafting') || c.question.includes('Who is this story about')))?.answer;
                        if (storyAboutAnswer) {
                            setExtraAnswers(prev => ({ ...prev, storyAbout: storyAboutAnswer }));
                        }
                   }
                   break;
              case 'relationshipContext':
                   // Check for any of the dynamic relationship context questions
                   isComplete = allConv.some(c => c.question && (
                     c.question.includes('place in their story') ||
                     c.question.includes('place do they hold') ||
                     c.question.includes('journey with them') ||
                     c.question.includes('part of yourself') ||
                     c.question.includes('role do they play') ||
                     c.question.includes('mean to you now') ||
                     c.question.includes('kind of place') ||
                     c.question.includes('influenced your story') ||
                     c.question.includes('how they matter') ||
                     c.question.includes('How did this story begin') ||
                     c.question.includes('relationship')
                   ));
                   break;
              case 'desiredEmotions':
                   isComplete = allConv.some(c => c.question && c.question.includes('feel'));
                   if (isComplete) {
                        // Try to restore selectedEmotions from the answer
                       const answer = allConv.find(c => c.question && c.question.includes('feel'))?.answer;
                       if (answer) {
                           setSelectedEmotions(answer.split(', '));
                           setExtraAnswers(prev => ({ ...prev, desiredEmotions: answer.split(', ') }));
                       }
                   }
                   break;
              case 'storyType':
                   isComplete = allConv.some(c => c.question && c.question.includes('How should this story be told'));
                   break;
              case 'genre':
                   isComplete = story.genres && story.genres.length > 0;
                   break;
              case 'artStyle':
                   isComplete = !!story.artStyle;
                   break;
              case 'length':
                   isComplete = !!story.numOfPages;
                   break;
              case 'numCharacters':
                   isComplete = !!story.numCharacters;
                   break;
              case 'characterName':
                   const numChars = story.numCharacters || 0;
                   const details = story.characterDetails || [];
                   isComplete = details.length >= numChars;
                   if (!isComplete) {
                       setCurrentCharacter({ index: details.length, name: "", details: "" });
                   }
                   break;
              case 'characterImages':
                   // Character images are processed into characterDetails entries.
                   // If we have all characterDetails entries, images were uploaded.
                   const imgCharsNeeded = story.numCharacters || 0;
                   const imgCharsDone = (story.characterDetails || []).length;
                   isComplete = imgCharsDone >= imgCharsNeeded;
                   if (!isComplete) {
                       setCurrentCharacter({ index: imgCharsDone, name: "", details: "" });
                   }
                   break;
              case 'wantHeroCharacter':
                   // Check if we asked about hero in either conversation array
                   isComplete = allConv.some(c => c.question && c.question.includes('hero'));
                   break;
              case 'selectTrainedCharacter':
                   // If we have a mainCharacterId, this is done.
                   if (story.mainCharacterId || story.mainCharacter) isComplete = true;
                   // If user said NO to hero, this step is skipped
                   else {
                       const heroAnswer = allConv.find(c => c.question && c.question.includes('hero'))?.answer;
                       if (heroAnswer === 'No') isComplete = true;
                       else isComplete = false;
                   }
                   break;
              case 'trainCharacterImages':
                   // If mainCharacterId is set, we assume training is done or selected.
                   isComplete = !!story.mainCharacterId || !!story.mainCharacter;
                   // Also check if skipped
                   if (!isComplete) {
                       const heroAnswer = allConv.find(c => c.question && c.question.includes('hero'))?.answer;
                       if (heroAnswer === 'No') isComplete = true;
                   }
                   break;
              case 'confirm':
                   isComplete = confirmAnswer === 'yes' || confirmAnswer === 'y';
                   break;
              case 'storyDirection':
                   // Complete only if user already answered
                   isComplete = !!storyDirectionAnswer;
                   break;
              case 'unforgettableMoment1':
                   // Only relevant for option 2 flow
                   if (storyDirectionAnswer === '1') {
                     isComplete = true; // Skip for option 1
                   } else {
                     isComplete = allConv.some(c => c.question && c.question.includes('unforgettable moments'));
                   }
                   break;
              case 'unforgettableMoment2':
                   // Only relevant for option 2 flow
                   if (storyDirectionAnswer === '1') {
                     isComplete = true; // Skip for option 1
                   } else {
                     isComplete = allConv.some(c => c.question && c.question.includes('One more will help'));
                   }
                   break;
              default:
                   isComplete = false;
          }

          if (!isComplete) {
              nextStepStr = step;
              found = true;
              break;
          }
      }

      // If option 1 was selected and all steps are complete, redirect to questioner
      if (nextStepStr === 'storyDirection' && storyDirectionAnswer === '1') {
        // Option 1 was already selected — redirect
        addBotMessage("Redirecting you now... 🎉");
        setCurrentStep('storyDirection');
        return;
      }

      const prompt = getStepPrompt(nextStepStr);

      if (nextStepStr === 'confirm') {
           showConfirmation(restoredFormData);
           return;
      }

      if (nextStepStr === 'storyDirection') {
           addBotMessage(
`Awesome! One last thing 😊

How would you like to continue?

1️⃣ Guide me further with questions  
2️⃣ I already know what the book should be about

(Type 1 or 2)`,
            "storyDirection"
           );
           setCurrentStep("storyDirection");
           return;
      }

      if (nextStepStr === 'gistInput') {
           addBotMessage("Great 💫 Please describe what your book should be about. This will become your final story moment.");
           setCurrentStep("gistInput");
           return;
      }
      
      // Handle Extra Questions (need extra_ prefix)
      if (isExtraQuestion(nextStepStr)) {
           // Ensure we don't duplicate the question if it was the last thing sent
           const fullStep = `extra_${nextStepStr}`;
           addBotMessage(prompt || (getQuestionById(nextStepStr)?.question), fullStep);
           setCurrentStep(fullStep);
           setExtraQuestionIndex(STORY_QUESTIONS.findIndex(q => q.id === nextStepStr));
      } else {
           if (prompt) addBotMessage(prompt, nextStepStr);
           setCurrentStep(nextStepStr);
      }
  };

  // Loading phase animation
  useEffect(() => {
    if (!storyLoading) {
      setLoadingPhase(0);
      return;
    }

    const interval = setInterval(() => {
      setLoadingPhase((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 10000);

    return () => clearInterval(interval);
  }, [storyLoading]);

  const getLoadingText = () => LOADING_MESSAGES[loadingPhase];

  const normalizeExtraAnswer = (answer) => {
    if (typeof answer === 'string') {
      return answer.trim();
    }
    if (answer && typeof answer === 'object' && typeof answer.custom === 'string') {
      return answer.custom.trim();
    }
    return '';
  };

  // Genre selection handler
  const proceedAfterGenreSelection = (updatedGenres) => {
    if (!updatedGenres || updatedGenres.length === 0) return;

    addBotMessage(`Great choice${updatedGenres.length > 1 ? "s" : ""}! 🎉`);
    updateFieldAPI('genres', updatedGenres); // Save to backend
    updateFirstPageConversationAPI('How should this story feel?', updatedGenres.join(', '), 'genre');

    // Save default numCharacters (2) to backend — user will adjust on TemplateSelection page
    updateFieldAPI('numCharacters', parseInt(formData.numCharacters || '2'));

    if (isEditing) {
      setIsEditing(false);
    }

    // Go directly to storyDirection (numCharacters and confirm removed from flow)
    setTimeout(() => {
      addBotMessage(
`Awesome! One last thing 😊

How would you like to continue?

1️⃣ Guide me further with questions  
2️⃣ I already know what the book should be about

(Type 1 or 2)`,
        "storyDirection"
      );
      setCurrentStep("storyDirection");
    }, 500);
  };

  // Handle genre chip selection
  const handleGenreChipSelect = (genre) => {
    let nextGenres = [];
    
    setFormData(prev => {
      const existing = prev.genres || [];
      if (existing.includes(genre)) {
        nextGenres = existing.filter(g => g !== genre);
        return { ...prev, genres: nextGenres };
      }



      if (existing.length >= 2) {
        addBotMessage("⚠️ You can select up to 2 themes only.");
        return prev;
      }

      nextGenres = [...existing, genre];
      return { ...prev, genres: nextGenres };
    });

    const isSelected = (formData.genres || []).includes(genre);
    if (!isSelected) {
      addUserMessage(getGenreDisplayLabel(genre));
      
      setTimeout(() => {
        if (nextGenres.length === 1) {
          addBotMessage("👍 You can select **one more theme**, or click **Continue** to proceed.");
        }
        if (nextGenres.length === 2) {
          proceedAfterGenreSelection(nextGenres);
        }
      }, 0);
    }
  };

  // Handle page count selection
  const handlePageCountSelect = (pageCount) => {
    setFormData(prev => ({ ...prev, length: pageCount.toString() }));
    addUserMessage(pageCount.toString());
    addBotMessage(`Perfect! ${pageCount} pages it is! 📄`);
    updateFieldAPI('numOfPages', parseInt(pageCount)); // Save to backend
    updateFirstPageConversationAPI('Awesome! How many pages you want your story to be?', pageCount.toString(), 'length');
    
    if (isEditing) {
      setIsEditing(false);
      showConfirmation({ ...formData, length: pageCount.toString() });
    } else {
      goToNextStep();
    }
  };

  // Handle art style selection
  const handleArtStyleSelect = (style) => {
    setFormData(prev => ({ ...prev, artStyle: style }));
    addUserMessage(style);
    addBotMessage(`Beautiful! ${style} style it is! 🎨`);
    updateFieldAPI('artStyle', style); // Save to backend
    updateFirstPageConversationAPI('What art style would you like for your story illustrations?', style, 'artStyle');

    if (isEditing) {
      setIsEditing(false);
      showConfirmation({ ...formData, artStyle: style });
    } else {
      goToNextStep();
    }
  };



  // Handle extra question selection
  const handleExtraQuestion = (questionId, answer, isCustomText = false) => {
    // console.log("Extra Question:", questionId, "Answer:", answer);
    
    const currentQuestion = STORY_QUESTIONS.find(q => q.id === questionId);
    
    // Handle multi-select questions (if any remain)
    if (currentQuestion?.multiSelect) {
      setSelectedEmotions(prev => {
        if (prev.includes(answer)) {
          return prev.filter(e => e !== answer);
        } else {
          return [...prev, answer];
        }
      });
      return;
    }

    setExtraAnswers(prev => ({
      ...prev,
      [questionId]: isCustomText ? { custom: answer } : answer
    }));

    if (!isCustomText) {
      // Only add user message for chip selections, not for custom text (already added by handleSendMessage)
      addUserMessage(answer);
    }

    // Get the question text for saving
    const questionText = currentQuestion?.question || questionId;
    
    // Save to backend (async, don't await to keep UI responsive)
    saveQuestionAnswer(questionId, questionText, answer);

    // Determine next step based on STEP_FLOW
    // Special case: after storyAbout, pass answer directly to avoid React state timing issue
    if (questionId === "storyAbout") {
      goToNextStep({ storyAbout: answer });
      return;
    }

    // Special case: after desiredEmotions, add custom response message
    if (questionId === "desiredEmotions") {
      const lowerAbout = (extraAnswers.storyAbout || '').toLowerCase().trim();
      const pronoun = lowerAbout === 'myself' ? 'you' : 'them';
      addBotMessage(`Alright. This story should make ${pronoun} feel ${answer}.`);
      goToNextStep(); // Uses STEP_PROMPTS for next step
      return;
    }

    // Special case: after storyType, add custom response and continue
    if (questionId === "storyType") {
      const storyTypeValue = answer.toLowerCase(); // "poetic" or "narrative"
      addBotMessage(`Beautiful! Your story will be told in a ${storyTypeValue} style. ✨`);
      updateFieldAPI('storyType', storyTypeValue);
      goToNextStep();
      return;
    }

    // After unforgettableMoment2, go to gist input
    if (questionId === "unforgettableMoment2") {
      setFormData(prev => ({ ...prev, entryMode: "gist" }));
      setTimeout(() => {
        addBotMessage("Great 💫 Please describe what your book should be about. This will become the story draft.");
        setCurrentStep("gistInput");
      }, 500);
      return;
    }

    // For all other questions, use STEP_FLOW navigation
    goToNextStep();
  };

  // Confirm emotion selection
  const confirmEmotionSelection = () => {
    if (selectedEmotions.length === 0) {
      addBotMessage("Please select at least one emotion.");
      return;
    }
    
    const emotionsList = selectedEmotions.join(", ");
    addUserMessage(emotionsList);
    const lowerAbout = (extraAnswers.storyAbout || '').toLowerCase().trim();
    const pronoun = lowerAbout === 'myself' ? 'you' : 'them';
    addBotMessage(`Alright. This story should make ${pronoun} feel ${emotionsList}.`);
    
    setExtraAnswers(prev => ({
      ...prev,
      desiredEmotions: selectedEmotions
    }));

    // Move to genre selection
    setTimeout(() => {
      addBotMessage("How should this story feel?");
      setCurrentStep("genre");
    }, 500);
  };

  // Handle send message
  const handleSendMessage = () => {
    if (!userInput.trim() || loading) return;

    const input = userInput.trim();
    addUserMessage(input);
    setUserInput("");

    setTimeout(() => {
      processUserInput(input);
    }, 500);
  };

  // Process user text input
  const processUserInput = (input) => {
    switch (currentStep) {
      case "genre":
        if (input.toLowerCase() === "continue" && formData.genres && formData.genres.length > 0) {
          proceedAfterGenreSelection(formData.genres);
          return;
        }
        addBotMessage("Please pick a feeling from the options above.");
        break;

      case "length":
        const length = parseInt(input);
        if (length >= 1 && length <= 30) {
          handlePageCountSelect(length);
        } else {
          addBotMessage("Please select a page count from the options.");
        }
        break;

      case "numCharacters":
        const numChars = parseInt(input);
        if (numChars >= 1 && numChars <= 4) {
          handleCharacterCountSelect(numChars);
        } else {
          addBotMessage("Please select from the character count options.");
        }
        break;

      case "characterName":
        setCurrentCharacter(prev => ({ ...prev, name: input }));
        addBotMessage(`Nice 😊 Now upload one photo of ${input} so I can describe them automatically.`);
        updateFirstPageConversationAPI('Please provide the name of the character:', input, 'characterName');
        setShowUploadMenu(true);
        setCurrentStep("characterImages");
        break;

      case "characterImages":
        addBotMessage(`Please upload one photo of ${currentCharacter?.name || 'the character'} so I can describe them automatically.`);
        setShowUploadMenu(true);
        break;

      case "characterDetails":
        const newChar = { name: currentCharacter.name, details: input };
        const updatedFormData = {
          ...formData,
          characterDetails: [...formData.characterDetails, newChar]
        };

        setFormData(updatedFormData);
        
        const nextIndex = currentCharacter.index + 1;
        const totalChars = parseInt(updatedFormData.numCharacters, 10);
        
        if (nextIndex < totalChars) {
          addBotMessage(`Character added! ✅ Now, please provide the name of character #${nextIndex + 1}:`);
          setCurrentStep("characterName");
          setCurrentCharacter({ index: nextIndex, name: "", details: "" });
        } else {
          addBotMessage("Which character should be the **main character** ? (Type the name)");
          setCurrentStep("selectMainCharacter");
        }
        break;

      case "selectMainCharacter":
        const selected = formData.characterDetails.find(c =>
          c.name.toLowerCase() === input.toLowerCase()
        );

        if (!selected) {
          addBotMessage("Please type the exact character name from the list.");
          return;
        }

        setFormData(prev => ({ ...prev, mainCharacter: selected.name }));
        addBotMessage(`Upload **12-20 images** of ${selected.name}.`);
        setCurrentStep("trainCharacterImages");
        setShowUploadMenu(true);
        break;

      case "trainCharacterName":
        // Store the character name for training and ask for images
        setFormData(prev => ({ ...prev, trainingCharacterName: input }));
        addBotMessage(`Now upload **12-20 images** of ${input}.`);
        setCurrentStep("trainCharacterImages");
        setShowUploadMenu(true);
        break;

      case "confirm":
        updateFirstPageConversationAPI(CONFIRM_QUESTION_TEXT, input, "confirm");
        if (input.toLowerCase() === "yes" || input.toLowerCase() === "y") {
          addBotMessage(
`Awesome! One last thing 😊

How would you like to continue?

1️⃣ Guide me further with questions  
2️⃣ I already know what the book should be about

(Type 1 or 2)`
          );
          setCurrentStep("storyDirection");
        } else {
          addBotMessage("What would you like to change? (genre, length, characters)");
          setCurrentStep("edit");
          setIsEditing(true);
        }
        break;


      case "storyDirection":
        if (input === "1") {
          updateFirstPageConversationAPI(STORY_DIRECTION_QUESTION_TEXT, input, "storyDirection");
          // Option 1: Finalize story and redirect to questioner
          addBotMessage("Redirecting you now... 🎉");
          setLoading(true);
          (async () => {
            try {
              // Use existing storyId or call finalize
              const finalStoryId = storyId;
              if (!finalStoryId) {
                addBotMessage("❌ Story not initialized. Please start over.");
                setLoading(false);
                return;
              }
              
              const response = await api.post("/api/v1/story/finalize", { 
                storyId: finalStoryId,
                ...formData, 
                entryMode: "questionnaire" 
              });
              const { data } = response.data;
              if (data?.conversation) {
                localStorage.setItem(
                  "conversationData",
                  JSON.stringify({
                    storyId: finalStoryId,
                    conversation: data.conversation,
                  })
                );
              }
              setTimeout(() => {
                navigateTo(`/questioner/${encryptId(finalStoryId)}`);
              }, 800);
            } catch (error) {
              console.error("Story finalize failed:", error);
              addBotMessage("❌ Something went wrong. Please try again.");
              setLoading(false);
            }
          })();
        } 
        else if (input === "2") {
          updateFirstPageConversationAPI(STORY_DIRECTION_QUESTION_TEXT, input, "storyDirection");
          // Go directly to gist input (unforgettable moments commented out)
          setFormData(prev => ({ ...prev, entryMode: "gist" }));
          setTimeout(() => {
            addBotMessage("Great 💫 Please describe what your book should be about. This will become the story draft.");
            setCurrentStep("gistInput");
          }, 500);
        } 
        else {
          addBotMessage("Please type 1 or 2 to continue.");
        }
        break;

      case "gistInput":
        if (input.length < 20) {
          addBotMessage("Can you share a bit more detail so I can shape it into a story?");
          return;
        }

        const moment1 = normalizeExtraAnswer(extraAnswers.unforgettableMoment1);
        const moment2 = normalizeExtraAnswer(extraAnswers.unforgettableMoment2);
        const finalPrompt = input.trim();
        const gistParts = [moment1, moment2, finalPrompt].filter(Boolean);
        const composedGist = gistParts.length > 0
          ? `${gistParts.join('. ')}.`
          : finalPrompt;

        // Enhance the gist via FastAPI before submitting
        addBotMessage(" Enhancing your story idea...");
        setLoading(true);
        (async () => {
          try {
            const enhanceRes = await api.post("/api/v1/story/enhance-gist", {
              storyId,
              text: composedGist
            });
            const enhancedGist = enhanceRes.data?.data?.enhanced_gist || composedGist;
            const wasEnhanced = enhanceRes.data?.data?.was_enhanced;

            if (wasEnhanced) {
              addBotMessage("🌟 Your story idea has been enriched! Proceeding...");
            }

            const nextData = { ...formData, entryMode: "gist", gist: enhancedGist };
            setFormData(nextData);
            setLoading(false);
            handleSubmit(nextData);
          } catch (err) {
            console.error("Gist enhancement failed, using original:", err);
            // Fallback: use original gist if enhance fails
            const nextData = { ...formData, entryMode: "gist", gist: composedGist };
            setFormData(nextData);
            setLoading(false);
            handleSubmit(nextData);
          }
        })();
        break;

      case "edit":
        const editChoice = input.toLowerCase();

        if (editChoice.includes("genre")) {
          addBotMessage("Select the theme or occasion.");
          setCurrentStep("genre");
        } 
        else if (editChoice.includes("length")) {
          addBotMessage("How many pages?");
          setCurrentStep("length");
        } 
        else if (editChoice.includes("character")) {
          setFormData(prev => ({ ...prev, characterDetails: [] }));
          // Clear characterDetails in DB before re-adding
          updateFieldAPI('characterDetails', []);
          addBotMessage("Let's start over with characters. What's the name of your first character?");
          setCurrentStep("characterName");
          setCurrentCharacter({ index: 0, name: "", details: "" });
        } 
        else {
          addBotMessage("Please specify what you'd like to edit: genre, length, or characters.");
        }
        break;

      default:
        // Handle extra questions - allow custom text input from main input bar
        if (currentStep.startsWith("extra_")) {
          const questionId = currentStep.replace("extra_", "");
          const question = STORY_QUESTIONS.find(q => q.id === questionId);
          
          if (question && question.hasCustomInput) {
            // Process as custom text answer
            handleExtraQuestion(questionId, input, true);
          } else {
            addBotMessage("Please select an option from the chips above.");
          }
        }
        break;
    }
  };

  // Show confirmation
  const showConfirmation = (dataOverride) => {
    const summaryData = dataOverride ?? formData;
    const summary = `
  📚 **Story Summary:**
  - Mood: ${(summaryData.genres || []).map(getGenreDisplayLabel).join(', ')}
  - Characters: ${summaryData.numCharacters}

  Is this correct? (Type 'yes' to proceed or 'no' to make changes)
    `;
    addBotMessage(summary);
    setCurrentStep("confirm");
  };

  // Submit handler
  const handleSubmit = async (payload) => {
    let dataToSend = payload || formData;

    // Reload-safe fallback: if local character details are short, try DB source of truth.
    if (dataToSend.entryMode === "gist") {
      const requiredCharacters = Number(dataToSend.numCharacters) || 0;
      const localCharacterCount = Array.isArray(dataToSend.characterDetails)
        ? dataToSend.characterDetails.length
        : 0;

      if (requiredCharacters > 0 && localCharacterCount < requiredCharacters && storyId) {
        try {
          const latestStoryRes = await api.get(`/api/v1/story/${storyId}`);
          const latestStory = latestStoryRes?.data?.data?.story;
          const dbCharacterDetails = Array.isArray(latestStory?.characterDetails)
            ? latestStory.characterDetails
            : [];
          const dbNumCharacters = Number(latestStory?.numCharacters) || requiredCharacters;

          if (dbCharacterDetails.length >= dbNumCharacters) {
            dataToSend = {
              ...dataToSend,
              numCharacters: String(dbNumCharacters),
              characterDetails: dbCharacterDetails,
            };
            setFormData(prev => ({
              ...prev,
              numCharacters: String(dbNumCharacters),
              characterDetails: dbCharacterDetails,
            }));
          }
        } catch (rehydrateError) {
          console.error("Failed to rehydrate character details before submit:", rehydrateError);
        }
      }
    }

    if (
      !dataToSend.genres || dataToSend.genres.length === 0
    ) {
      addBotMessage("❌ Please complete all story details before continuing.");
      return;
    }

    // Character details validation removed — character names/images are now entered on TemplateSelection page

    if (
      dataToSend.entryMode === "gist" &&
      (!dataToSend.gist || dataToSend.gist.length < 20)
    ) {
      addBotMessage("❌ Please provide a valid story idea (at least 20 characters).");
      return;
    }

    setLoading(true);
    addBotMessage("Creating your amazing story... ✨");

    try {
      // Check if we have a storyId from the init flow
      const finalStoryId = storyId;
      if (!finalStoryId) {
        addBotMessage("❌ Story not initialized. Please start over.");
        setLoading(false);
        return;
      }

      // Use finalize instead of start
      const response = await api.post("/api/v1/story/finalize", {
        storyId: finalStoryId,
        ...dataToSend
      });
      const { data } = response.data;

      if (dataToSend.entryMode === "questionnaire" && data?.conversation) {
        localStorage.setItem(
          "conversationData",
          JSON.stringify({
            storyId: finalStoryId,
            conversation: data.conversation,
          })
        );
      }

      setStoryLoading(true);
      
      setTimeout(async () => {
        addBotMessage("Redirecting you now... 🎉");
        if (dataToSend.entryMode === "questionnaire") {
          const encodedStoryId = encryptId(finalStoryId);
          navigateTo(`/questioner/${encodedStoryId}`);
        } else {
          addBotMessage("crafting a story filled with emotion ");
          try {
            await api.post('/api/v1/images/gist/preview-images', {
              gist: dataToSend.gist,
              genres: dataToSend.genres || [],
              storyId: finalStoryId
            });
            navigateTo(`/templateselection/${encryptId(finalStoryId)}`);
          } catch (previewErr) {
            console.error('Preview generation failed:', previewErr?.response?.data || previewErr);
            navigateTo(`/templateselection/${encryptId(finalStoryId)}`);
          } finally {
            setStoryLoading(false);
          }
        }
      }, 1200);
    } catch (error) {
      const errorMsg = error.response?.data?.message || "An error occurred";
      setMsg(errorMsg);
      addBotMessage(`Oops! ${errorMsg} Please try again.`);
      console.error("Error submitting story:", error);
    } finally {
      setLoading(false);
    }
  };

  // Upload handlers
  const handleCustomGenreUpload = async (files) => {
    if (!files || files.length === 0) return;
    setIsCustomGenreProcessing(true);

    const fd = new FormData();
    Array.from(files).forEach((file) => fd.append("files", file));

    try {
      setLoading(true);
      addBotMessage("📚 Uploading & creating your custom theme... (please do not reload or close the page)");

      const res = await api.post("/api/v1/story/upload-genre", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data?.process) {
        addBotMessage("✅ Custom theme processed successfully!");
      } else {
        addBotMessage("⚠️ Upload complete — processing may still be in progress.");
      }

      try {
        const refreshed = await api.get("/api/v1/story/custom-genres");
        const genres = refreshed.data.data?.genres || [];
        const activeGenre = refreshed.data.data?.activeGenre || (genres.length ? genres[0] : null);

        setCustomGenres(genres);

        if (activeGenre) {
          addBotMessage(`🧠 Custom writing style created: ${activeGenre}`);
          if (!formData.genres || (Array.isArray(formData.genres) && formData.genres.length === 0)) {
            addBotMessage("Select the created style from the options, or type 'continue' to proceed.");
          }
          setCurrentStep("genre");
        }
      } catch (e) {
        console.debug("Failed to refresh custom themes", e?.message || "");
      }
    } catch (err) {
      addBotMessage("❌ Failed to create custom theme. Check console for details.");
      console.error("UPLOAD FAILED", err?.response?.data || err);
    } finally {
      setLoading(false);
      setIsCustomGenreProcessing(false);
      setTriggerUploadFromGenre(false);
    }
  };

  const handleCharacterImageUpload = async (files) => {
    if (!files || files.length === 0) return;

    const fd = new FormData();
    fd.append("images", files[0]);
    fd.append("personName", currentCharacter.name);
    fd.append("sync", "true");
    fd.append("save_txt", "false");

    addBotMessage(`🧠 Analyzing ${currentCharacter.name}'s photo...`);

    try {
      const res = await api.post("/api/v1/story/character-details", fd, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      const caption = res.data.data.captions[0].caption;
      const newChar = { name: currentCharacter.name, details: caption };

      const updated = {
        ...formData,
        characterDetails: [...formData.characterDetails, newChar]
      };

      setFormData(updated);

      // Save character details to backend
      updateFieldAPI('characterDetails', newChar);
      updateFirstPageConversationAPI(
        `Upload an image of ${currentCharacter.name}:`,
        `Image uploaded and analyzed: ${caption.substring(0, 80)}...`,
        'characterImages'
      );

      const nextIndex = currentCharacter.index + 1;

      if (nextIndex < Number(formData.numCharacters)) {
        addBotMessage(`Character added! ✅ Enter name of character #${nextIndex + 1}:`);
        setCurrentCharacter({ index: nextIndex, name: "", details: "" });
        setCurrentStep("characterName");
      } else {
        addBotMessage("All characters added! ✅");
        
        if (isEditing) {
          setIsEditing(false);
          showConfirmation(updated);
        } else {
          goToNextStep("Do you want to make a hero or main character for the story?");
        }
      }
    } catch (err) {
      addBotMessage("❌ Failed to analyze image. Please try again, upload a clear image of the character.");
    }
  };



  // Handle upload cancel - reset UI state and fall back to previous question
  const handleUploadCancel = (inputType = 'file') => {
    // Reset processing states
    setIsCustomGenreProcessing(false);
    setTriggerUploadFromGenre(false);
    setShowUploadMenu(false);

    // Fall back based on current step
    if (currentStep === "characterImages") {
      // Go back to character name step
      addBotMessage(`No image uploaded. Please upload a photo of ${currentCharacter?.name || 'the character'} to continue.`);
      setShowUploadMenu(true);
    } else if (currentStep === "trainCharacterImages") {
      // Stay on training step
      addBotMessage("No images uploaded. Please upload 10-20 images for creating the character to continue.");
      setShowUploadMenu(true);
    } else {
      // For custom genre - go back to genre selection
      addBotMessage("Upload cancelled. Please select a theme or try uploading again.");
      setCurrentStep("genre");
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return {
    // Refs
    messagesEndRef,
    inputRef,
    imageInputRef,
    fileInputRef,
    
    // UI State
    showUploadMenu,
    setShowUploadMenu,
    triggerUploadFromGenre,
    setTriggerUploadFromGenre,
    isCustomGenreProcessing,
    setIsCustomGenreProcessing,
    showIntro,
    showFirstQuestion,
    loading,
    storyLoading,
    msg,
    
    // Form State
    formData,
    setFormData,
    messages,
    userInput,
    setUserInput,
    currentStep,
    setCurrentStep,
    currentCharacter,
    customGenres,
    
    // Extra Questions State
    extraQuestionIndex,
    extraAnswers,
    customTextInputs,
    setCustomTextInputs,
    selectedEmotions,
    
    // Tones and Art Styles
    tones,
    artStyles,
    
    
    // Handlers
    addBotMessage,
    addUserMessage,
    revertToMessage,
    getLoadingText,
    proceedAfterGenreSelection,
    handleGenreChipSelect,
    handlePageCountSelect,
    handleArtStyleSelect,
    handleExtraQuestion,
    confirmEmotionSelection,
    handleSendMessage,
    handleSubmit,
    handleCustomGenreUpload,
    handleCharacterImageUpload,
    handleUploadCancel,
    handleKeyPress,
    showConfirmation,
    
    // Subscription error modal
    subscriptionError,
    setSubscriptionError,
  };
};

export default useStoryForm;
