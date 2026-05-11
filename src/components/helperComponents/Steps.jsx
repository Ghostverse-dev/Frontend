import { ChevronRight } from 'lucide-react';

/**
 * Reusable Step component for consistent styling
 */
const Step = ({ number, label, status = 'inactive' }) => {
  // status: 'active' | 'completed' | 'inactive'
  const isActive = status === 'active';
  const isCompleted = status === 'completed';
  
  const circleClasses = `
    w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10
    rounded-full
    flex items-center justify-center
    font-bold text-xs sm:text-sm lg:text-base
    flex-shrink-0
    ${isActive 
      ? 'bg-purple-500 text-white ring-2 sm:ring-4 ring-purple-500/30' 
      : isCompleted 
        ? 'bg-purple-600 text-white' 
        : 'bg-gray-700 text-gray-400'
    }
  `;
  
  const labelClasses = `
    font-medium text-xs lg:text-sm
    whitespace-nowrap
    hidden lg:inline
    ${isActive || isCompleted ? 'text-white' : 'text-gray-500'}
  `;
  
  return (
    <div className="flex items-center gap-1 lg:gap-2 flex-shrink-0">
      <div className={circleClasses}>
        {isCompleted ? '✓' : number}
      </div>
      <span className={labelClasses}>{label}</span>
    </div>
  );
};

const StepSeparator = ({ active = false }) => (
  <ChevronRight 
    className={`flex-shrink-0 ${active ? 'text-purple-500' : 'text-gray-600'}`} 
    size={14} 
  />
);

const StepsContainer = ({ children }) => (
  <div className="w-full py-2 px-1 sm:py-3 sm:px-2 lg:py-4 lg:px-4">
    <div className="max-w-6xl mx-auto flex items-center justify-center gap-0.5 sm:gap-1 lg:gap-2">
      {children}
    </div>
  </div>
);

// Step 1: Story Details Page
const ProgressStep1 = () => {
  return (
    <StepsContainer>
      <Step number={1} label="Story Details" status="active" />
      <StepSeparator />
      <Step number={2} label="Memory Explorer" status="inactive" />
      <StepSeparator />
      <Step number={3} label="Summary" status="inactive" />
      <StepSeparator />
      <Step number={4} label="Craft Your Story" status="inactive" />
      <StepSeparator />
      <Step number={5} label="Weaving Your Story" status="inactive" />
      <StepSeparator />
      <Step number={6} label="Your Book" status="inactive" />
    </StepsContainer>
  );
};

// Step 2: Questioner Page
const ProgressStep2 = () => {
  return (
    <StepsContainer>
      <Step number={1} label="Story Details" status="completed" />
      <StepSeparator active />
      <Step number={2} label="Memory Explorer" status="active" />
      <StepSeparator />
      <Step number={3} label="Summary" status="inactive" />
      <StepSeparator />
      <Step number={4} label="Craft Your Story" status="inactive" />
      <StepSeparator />
      <Step number={5} label="Weaving Your Story" status="inactive" />
      <StepSeparator />
      <Step number={6} label="Your Book" status="inactive" />
    </StepsContainer>
  );
};

// Step 3: Refined Page
const ProgressStep3 = () => {
  return (
    <StepsContainer>
      <Step number={1} label="Story Details" status="completed" />
      <StepSeparator active />
      <Step number={2} label="Memory Explorer" status="completed" />
      <StepSeparator active />
      <Step number={3} label="Summary" status="active" />
      <StepSeparator />
      <Step number={4} label="Craft Your Story" status="inactive" />
      <StepSeparator />
      <Step number={5} label="Weaving Your Story" status="inactive" />
      <StepSeparator />
      <Step number={6} label="Your Book" status="inactive" />
    </StepsContainer>
  );
};

// Step 4: Craft Your Story Page
const ProgressStep4 = () => {
  return (
    <StepsContainer>
      <Step number={1} label="Story Details" status="completed" />
      <StepSeparator active />
      <Step number={2} label="Memory Explorer" status="completed" />
      <StepSeparator active />
      <Step number={3} label="Summary" status="completed" />
      <StepSeparator active />
      <Step number={4} label="Craft Your Story" status="active" />
      <StepSeparator />
      <Step number={5} label="Weaving Your Story" status="inactive" />
      <StepSeparator />
      <Step number={6} label="Your Book" status="inactive" />
    </StepsContainer>
  );
};

// Step 5: Weaving Your Story Page
const ProgressStep5 = () => {
  return (
    <StepsContainer>
      <Step number={1} label="Story Details" status="completed" />
      <StepSeparator active />
      <Step number={2} label="Memory Explorer" status="completed" />
      <StepSeparator active />
      <Step number={3} label="Summary" status="completed" />
      <StepSeparator active />
      <Step number={4} label="Craft Your Story" status="completed" />
      <StepSeparator active />
      <Step number={5} label="Weaving Your Story" status="active" />
      <StepSeparator />
      <Step number={6} label="Your Book" status="inactive" />
    </StepsContainer>
  );
};

// Step 6: Results Page
const ProgressStep6 = () => {
  return (
    <StepsContainer>
      <Step number={1} label="Story Details" status="completed" />
      <StepSeparator active />
      <Step number={2} label="Memory Explorer" status="completed" />
      <StepSeparator active />
      <Step number={3} label="Summary" status="completed" />
      <StepSeparator active />
      <Step number={4} label="Craft Your Story" status="completed" />
      <StepSeparator active />
      <Step number={5} label="Weaving Your Story" status="completed" />
      <StepSeparator active />
      <Step number={6} label="Your Book" status="completed" />
    </StepsContainer>
  );
};

export {ProgressStep1, ProgressStep2, ProgressStep3, ProgressStep4, ProgressStep5, ProgressStep6};