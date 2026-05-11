/**
 * Reusable Chip Selector Component
 * Displays options as clickable chips with responsive sizing
 */
const ChipSelector = ({
  title,
  options = [],
  selected = [],
  onSelect,
  multiSelect = false,
  showCustomHint = false,
  followUp = null,
  confirmButton = null, // { label, onClick } for confirm button
  className = ""
}) => {
  const isSelected = (option) => {
    if (multiSelect) {
      return Array.isArray(selected) && selected.includes(option);
    }
    return selected === option;
  };

  return (
    <div className={`inline-block bg-purple-900/20 border border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.10)] rounded-xl px-3 py-3 sm:px-4 sm:py-4 w-full max-w-lg ${className}`}>
      {/* Title */}
      {title && (
        <p className="text-xs sm:text-sm font-semibold text-gray-200 mb-2 sm:mb-3 whitespace-pre-line">
          {title}
        </p>
      )}

      {/* Chip Options */}
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {options.map((option, idx) => (
          <button
            key={idx}
            onClick={() => onSelect(option)}
            className={`
              px-3 py-1.5
              sm:px-4 sm:py-2
              rounded-full
              text-xs sm:text-sm
              font-medium
              transition-all
              duration-200
              border
              ${isSelected(option)
                ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-500/30' 
                : 'bg-gray-800/50 border-gray-700 text-gray-300 hover:bg-gray-700 hover:border-purple-500 hover:text-white'
              }
            `}
          >
            {option}
          </button>
        ))}
      </div>

      {/* Follow-up text */}
      {followUp && (
        <p className="text-xs text-gray-400 mt-2 sm:mt-3 italic">
          {followUp}
        </p>
      )}

      {/* Hint to use input bar */}
      {showCustomHint && (
        <p className="text-xs text-gray-500 mt-2 sm:mt-3">
          ✍️ Or type your own answer below
        </p>
      )}

      {/* Confirm Button (for multi-select) */}
      {confirmButton && (
        <button
          onClick={confirmButton.onClick}
          className="
            mt-3 sm:mt-4 w-full
            bg-purple-600 hover:bg-purple-700
            text-white
            py-2 px-4 rounded-lg
            transition
            text-xs sm:text-sm
            font-medium
          "
        >
          {confirmButton.label}
        </button>
      )}
    </div>
  );
};

export default ChipSelector;
