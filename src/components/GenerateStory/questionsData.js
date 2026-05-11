// Questions Data for Story Generation Flow
// This file contains all the questions, options, and configuration for the story creation flow

// Standard genre options
export const GENRE_OPTIONS = [
  "Fantasy",
  "Adventure", 
  "Family",
  "Mystery",
  "Housewarming",
  "Corporate Promotion",
  "Marriage",
  "Baby Shower",
  "Birthday",
  "Sci-Fi"
];

// UI-only labels for standard genres.
// Backend should continue receiving the canonical values from GENRE_OPTIONS.
export const GENRE_DISPLAY_MAP = {
  "Fantasy": "A magical world ✨",
  "Adventure": "Full of wonder & discovery 🌍",
  "Family": "Warm & close to home ❤️",
  "Mystery": "With a little intrigue 🌙",
  "Housewarming": "A new beginning 🏡",
  "Corporate Promotion": "Ambition & achievement 🏆",
  "Marriage": "A love story 💫",
  "Baby Shower": "New life, new love 🌸",
  "Birthday": "A celebration of them 🎂",
  "Sci-Fi": "Boundless & imaginative 🚀"
};

export const getGenreDisplayLabel = (genre) => GENRE_DISPLAY_MAP[genre] || genre;

// Page count options
export const PAGE_COUNT_OPTIONS = [5, 10, 15, 20, 25];

// ================== Relationship Context (Step 2) ==================

// Maps each "storyAbout" answer to a contextual follow-up question + options
export const RELATIONSHIP_CONTEXT_MAP = {
  "Myself": {
    question: "Where are you in your story right now?",
    options: [
      "I'm figuring things out",
      "I'm growing",
      "I'm starting something new",
      "I'm healing",
      "I'm reflecting on my journey",
      "I'm finding my way again"
    ]
  },
  "My parent": {
    question: "How would you describe your relationship with them?",
    options: [
      "They've always been there for me",
      "They've guided me through life",
      "They shaped who I am",
      "We've had our ups and downs",
      "I'm learning to understand them better",
      "I feel deeply connected to them"
    ]
  },
  "My partner": {
    question: "What are they to you?",
    options: [
      "We're building a life together",
      "They're my safe place",
      "We've grown together",
      "They understand me deeply",
      "They bring out the best in me",
      "I can't imagine life without them"
    ]
  },
  "My child": {
    question: "What role do you play in their life?",
    options: [
      "I'm raising them",
      "I'm guiding them as they grow",
      "They're teaching me new things",
      "We're learning from each other",
      "I'm watching them become themselves",
      "They're the center of my world"
    ]
  },
  "My pet": {
    question: "What are they to you?",
    options: [
      "They're part of my family",
      "They're my constant companion",
      "They bring me comfort",
      "They make every day better",
      "They've been there through everything",
      "I miss them deeply"
    ]
  },
  "A friend": {
    question: "What kind of friend are they to you?",
    options: [
      "We've grown up together",
      "They're always there for me",
      "We've shared a lot together",
      "They understand me",
      "They make life lighter",
      "I can always count on them"
    ]
  },
  "A mentor": {
    question: "How have they influenced your life?",
    options: [
      "They believed in me",
      "They guided me",
      "They pushed me to grow",
      "They changed my path",
      "They helped shape my decisions",
      "They showed me what I'm capable of"
    ]
  },
  "My Team": {
    question: "What does this team mean to you?",
    options: [
      "We've built something together",
      "We've had each other's back",
      "We've grown together",
      "We've been through a lot",
      "They make the work meaningful",
      "It feels like more than just work"
    ]
  },
  "Someone I love": {
    question: "What do they mean to you?",
    options: [
      "They mean a lot to me",
      "They make my life better",
      "I feel deeply connected to them",
      "They bring me happiness",
      "They inspire me",
      "I see them in my future"
    ]
  },
  "Someone I miss": {
    question: "How do you think of them now?",
    options: [
      "I think about them often",
      "I miss their presence",
      "I hold on to our memories",
      "They're still a part of me",
      "I feel them in small moments",
      "They still meant a lot to me"
    ]
  },
  "Someone else": {
    question: "Tell me how they matter to you.",
    options: [
      "They're part of my journey",
      "They left a mark on me",
      "They changed how I see things",
      "Our paths crossed for a reason",
      "They taught me something important",
      "They're more special than they know"
    ]
  }
};

// Default relationship context (fallback)
export const DEFAULT_RELATIONSHIP_CONTEXT = {
  question: "Tell me how they matter to you.",
  options: [
    "They're part of my journey",
    "They left a mark on me",
    "They changed how I see things",
    "Our paths crossed for a reason",
    "They taught me something important",
    "They're more special than they know"
  ]
};

// Get relationship context data (question + options) based on storyAbout answer
export const getRelationshipContextData = (storyAboutAnswer) => {
  if (!storyAboutAnswer) return DEFAULT_RELATIONSHIP_CONTEXT;
  // Check for exact match first
  const directMatch = RELATIONSHIP_CONTEXT_MAP[storyAboutAnswer];
  if (directMatch) return directMatch;
  // Case-insensitive partial match
  const lowerAnswer = storyAboutAnswer.toLowerCase();
  for (const [key, data] of Object.entries(RELATIONSHIP_CONTEXT_MAP)) {
    if (lowerAnswer.includes(key.toLowerCase()) || key.toLowerCase().includes(lowerAnswer)) {
      return data;
    }
  }
  return DEFAULT_RELATIONSHIP_CONTEXT;
};

// Get emotion question text based on storyAbout answer
export const getEmotionQuestion = (storyAboutAnswer) => {
  if (!storyAboutAnswer) return "What feeling should stay with them long after it ends?";
  const lower = storyAboutAnswer.toLowerCase().trim();
  if (lower === "myself") {
    return "What feeling should stay with you long after it ends?";
  }
  return "What feeling should stay with them long after it ends?";
};

// Character count options
export const CHARACTER_COUNT_OPTIONS = [1, 2, 3, 4];

// Story flow questions configuration
export const STORY_QUESTIONS = [
  {
    id: "storyAbout",
    step: "extra_storyAbout",
    question: "Who is this story about?",
    options: [
      "Myself",
      "My parent",
      "My partner",
      "My child",
      "My pet",
      "A friend",
      "A mentor",
      "My Team",
      "Someone I love",
      "Someone I miss",
      "Someone else"
    ],
    hasCustomInput: false,
    multiSelect: false
  },
  {
    id: "relationshipContext",
    step: "extra_relationshipContext",
    question: "Tell me how they matter to you.", // Default — overridden dynamically based on storyAbout
    options: [], // Populated dynamically via getRelationshipContextData()
    conditionalOptionsKey: "storyAbout", // Options depend on storyAbout answer
    dynamicQuestion: true, // Flag: question text is also dynamic
    hasCustomInput: true,
    customInputPlaceholder: "✍️ In your own words (optional)",
    multiSelect: false
  },
  {
    id: "desiredEmotions",
    step: "extra_desiredEmotions",
    question: "When they read this book, what feeling should stay with them long after it ends?",
    dynamicQuestion: true,
    conditionalQuestionKey: "storyAbout", // Swaps question text based on storyAbout answer
    options: [ // fallback options if api fails
      "Loved",
      "Safe",
      "Joyful",
      "Playful",
      "Curious",
      "Brave",
      "Motivated",
      "Proud",
      "Remembered",
      "Understood"
    ],
    multiSelect: false,
    getConfirmationText: (storyAboutAnswer) => {
      const lower = (storyAboutAnswer || '').toLowerCase().trim();
      return lower === 'myself'
        ? "Alright. This story should make you feel [selected]."
        : "Alright. This story should make them feel [selected].";
    }
  },
  {
    id: "storyType",
    step: "extra_storyType",
    question: "How should this story be told?",
    options: ["Poetic", "Narrative"],
    hasCustomInput: false,
    multiSelect: false
  },
  {
    id: "heroCharacter",
    step: "extra_heroCharacter",
    question: "In the below characters who you want to be the hero in your story?",
    options: [], // Will be populated from characterDetails
    dynamicOptions: true,
    multiSelect: false
  },
];

// Loading messages for story generation
export const LOADING_MESSAGES = [
  "Thinking...",
  "💫Crafting your story...",
  "🌟Weaving the narrative...",
  "✨Almost there...",
  "🌟Thank you for your patience...",
  "💫Putting on the finishing touches...",
  "🪄 Summoning imagination...",
  " Bringing your characters to life...",
  "🌌 Building your story universe...",
  "🧩 Connecting the story pieces...",
  "📜 Writing the magic between the lines...",
  "🌠 A spark of creativity is forming...",
  "🪄 Casting the storytelling spell...",
  "📖 Your tale is unfolding...",
  " The magic is taking shape...",
  "🌟 Your story world is coming alive...",
  "🎭 Giving personality to your characters...",
  "🌈 Adding a little more wonder...",
  "🧙‍♂️ A storyteller is at work...",
  "🌙 Almost ready to reveal..."
];

// Initial form data
export const INITIAL_FORM_DATA = {
  genres: [],
  artStyle: "",
  // length: "15",
  numCharacters: "2",
  characterDetails: [],
  entryMode: "questionnaire",
  gist: "",
};

// Step flow order
export const STEP_FLOW = [
  "storyAbout",           // 1. Whose story are we crafting?
  "relationshipContext",   // 2. Contextual relationship question (dynamic based on storyAbout)
  "desiredEmotions",      // 3. What should they feel?
  "storyType",            // 4. How should this story be told? (poetic / narrative)
  "genre",                // 5. Genre selection
  "storyDirection",       // 6. Text or questions
];

// Prompts for non-question steps (used when navigating)
export const STEP_PROMPTS = {
  genre: "What feeling should flow through the story?",
  artStyle: "What art style would you like for your story illustrations?",
  // length: "Awesome! How many pages you want your story to be?",
  numCharacters: "Great! How many characters you want to include in your story?",
  characterName: "Please provide the name of the character:",
  characterImages: "Upload an image of the character:",
  wantHeroCharacter: "Do you want to make a hero or main character for the story?",
  selectTrainedCharacter: "Select a trained character or add a new one:",
  trainCharacterImages: "Upload 5-20 images to train the character:",
  confirm: null, // Special handling
  storyDirection: null, // Special handling
};

// Get prompt for a step (returns question text for extra questions, or STEP_PROMPTS for others)
export const getStepPrompt = (stepName) => {
  const question = getQuestionById(stepName);
  if (question) {
    return question.question;
  }
  return STEP_PROMPTS[stepName] || null;
};

// Get question by ID
export const getQuestionById = (id) => {
  return STORY_QUESTIONS.find(q => q.id === id);
};

// Get next question after current (for STORY_QUESTIONS only)
export const getNextQuestion = (currentId) => {
  const currentIndex = STORY_QUESTIONS.findIndex(q => q.id === currentId);
  if (currentIndex === -1 || currentIndex >= STORY_QUESTIONS.length - 1) {
    return null;
  }
  return STORY_QUESTIONS[currentIndex + 1];
};

// ================== STEP_FLOW Navigation Helpers ==================

// Get index of a step in STEP_FLOW
export const getStepIndex = (stepName) => {
  return STEP_FLOW.indexOf(stepName);
};

// Get next step in STEP_FLOW
export const getNextStep = (currentStep) => {
  // Strip "extra_" prefix if present
  const cleanStep = currentStep.startsWith("extra_") 
    ? currentStep.replace("extra_", "") 
    : currentStep;
  
  const currentIndex = STEP_FLOW.indexOf(cleanStep);
  if (currentIndex === -1 || currentIndex >= STEP_FLOW.length - 1) {
    return null;
  }
  return STEP_FLOW[currentIndex + 1];
};

// Get previous step in STEP_FLOW
export const getPrevStep = (currentStep) => {
  const cleanStep = currentStep.startsWith("extra_") 
    ? currentStep.replace("extra_", "") 
    : currentStep;
  
  const currentIndex = STEP_FLOW.indexOf(cleanStep);
  if (currentIndex <= 0) {
    return null;
  }
  return STEP_FLOW[currentIndex - 1];
};

// Check if a step corresponds to a STORY_QUESTIONS extra question
export const isExtraQuestion = (stepName) => {
  return STORY_QUESTIONS.some(q => q.id === stepName);
};

// Get the step name with appropriate prefix (extra_ for questions)
export const formatStepName = (stepName) => {
  if (isExtraQuestion(stepName)) {
    return `extra_${stepName}`;
  }
  return stepName;
};
