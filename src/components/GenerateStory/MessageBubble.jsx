/**
 * Message Bubble Component
 * Renders chat messages with user/bot differentiation
 * Responsive design with mobile-friendly sizing
 * Copy & Revert buttons below each message with hover tooltips
 */
import { useState } from 'react';
import { Copy, Check, Undo2 } from 'lucide-react';

const MessageBubble = ({ message, onRevert }) => {
  const isUser = message.type === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className="max-w-[85%] sm:max-w-xl group">
        {/* Heading */}
        <p
          className={`text-xs sm:text-sm font-semibold mb-1 ${
            isUser
              ? 'text-gray-400 text-right'
              : 'text-purple-300'
          }`}
        >
          {isUser ? 'You' : 'Ghost'}
        </p>

        {/* Bubble */}
        <div
          className={`px-3 py-2 sm:px-4 sm:py-3 rounded-2xl ${
            isUser
              ? 'bg-[#1e293b] text-white rounded-br-none border border-gray-700'
              : 'bg-purple-900/40 text-gray-100 rounded-bl-none border border-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
          }`}
        >
          <p className="whitespace-pre-line text-sm sm:text-base leading-relaxed">
            {message.text}
          </p>
        </div>

        {/* Action Buttons - Below the message */}
        <div className={`flex gap-1 mt-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 ${
          isUser ? 'justify-end' : 'justify-start'
        }`}>
          {/* Copy Button */}
          <button
            onClick={handleCopy}
            className={`
              relative p-1.5 rounded-md
              transition-all duration-200
              ${isUser 
                ? 'text-gray-500 hover:text-white hover:bg-purple-500/30' 
                : 'text-gray-500 hover:text-white hover:bg-gray-700/50'}
              group/copy
            `}
          >
            {copied ? (
              <Check size={14} className="text-green-400" />
            ) : (
              <Copy size={14} />
            )}
            {/* Tooltip */}
            <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded-md whitespace-nowrap opacity-0 group-hover/copy:opacity-100 transition-opacity duration-200 pointer-events-none border border-gray-700">
              {copied ? 'Copied!' : 'Copy message'}
            </span>
          </button>

          {/* Revert Button */}
          {onRevert && (
            <button
              onClick={onRevert}
              className={`
                relative p-1.5 rounded-md
                transition-all duration-200
                ${isUser 
                  ? 'text-gray-500 hover:text-white hover:bg-purple-500/30' 
                  : 'text-gray-500 hover:text-white hover:bg-gray-700/50'}
                group/revert
              `}
            >
              <Undo2 size={14} />
              {/* Tooltip */}
              <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded-md whitespace-nowrap opacity-0 group-hover/revert:opacity-100 transition-opacity duration-200 pointer-events-none border border-gray-700">
                Go to previous question
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
