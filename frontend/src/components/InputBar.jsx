import React, { useState, useRef } from 'react';
import { Send, Image, Video, Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import { toast } from 'sonner';

const InputBar = ({ onSendMessage, onGenerateImage, onGenerateVideo, disabled }) => {
  const [input, setInput] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const textareaRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim() && !disabled) {
      onSendMessage(input);
      setInput('');
      setShowOptions(false);
    }
  };

  const handleGenerateImage = () => {
    if (input.trim() && !disabled) {
      onGenerateImage(input);
      setInput('');
      setShowOptions(false);
    } else {
      toast.error('Please enter a prompt');
    }
  };

  const handleGenerateVideo = () => {
    if (input.trim() && !disabled) {
      onGenerateVideo(input);
      setInput('');
      setShowOptions(false);
    } else {
      toast.error('Please enter a prompt');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="relative p-6 border-t border-borderLight backdrop-blur-2xl bg-surface/80">
      <div className="max-w-4xl mx-auto">
        {showOptions && (
          <div className="mb-4 flex space-x-2" data-testid="generation-options">
            <Button
              onClick={handleGenerateImage}
              disabled={disabled}
              className="bg-surfaceElevated hover:bg-surfaceElevated/80 border border-primary/30 text-textPrimary font-body rounded-xl transition-all hover:-translate-y-0.5"
              data-testid="generate-image-button"
            >
              <Image size={16} className="mr-2" />
              Generate Image
            </Button>
            <Button
              onClick={handleGenerateVideo}
              disabled={disabled}
              className="bg-surfaceElevated hover:bg-surfaceElevated/80 border border-secondary/30 text-textPrimary font-body rounded-xl transition-all hover:-translate-y-0.5"
              data-testid="generate-video-button"
            >
              <Video size={16} className="mr-2" />
              Generate Video
            </Button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="relative">
          <div className="relative flex items-end space-x-2">
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask Lyra anything or describe what you want to create..."
                disabled={disabled}
                rows={1}
                className="w-full px-6 py-4 pr-12 bg-surfaceElevated border border-borderLight rounded-2xl resize-none focus:outline-none focus:ring-1 focus:ring-primary/50 text-textPrimary placeholder-textSecondary font-body transition-all"
                style={{ minHeight: '56px', maxHeight: '200px' }}
                data-testid="chat-input"
              />
              <button
                type="button"
                onClick={() => setShowOptions(!showOptions)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-textSecondary hover:text-primary transition-colors"
                data-testid="toggle-options-button"
              >
                <Sparkles size={20} />
              </button>
            </div>

            <Button
              type="submit"
              disabled={disabled || !input.trim()}
              className="bg-primary hover:bg-primary/90 text-background font-body font-medium rounded-xl p-4 transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
              data-testid="send-message-button"
            >
              <Send size={20} />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default InputBar;