import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Image, Video, MessageCircle } from 'lucide-react';

const EmptyState = ({ onStartChat, onGenerateImage, onGenerateVideo }) => {
  const suggestions = [
    {
      icon: MessageCircle,
      title: 'Start a conversation',
      description: 'Ask me anything, I\'m here to help',
      prompt: 'Tell me about yourself, Lyra',
      action: onStartChat,
      testId: 'suggestion-chat'
    },
    {
      icon: Image,
      title: 'Generate an image',
      description: 'Create beautiful 2D images',
      prompt: 'A serene mountain landscape at sunset',
      action: onGenerateImage,
      testId: 'suggestion-image'
    },
    {
      icon: Video,
      title: 'Create a video',
      description: 'Generate short video clips',
      prompt: 'A cat playing with a butterfly in a garden',
      action: onGenerateVideo,
      testId: 'suggestion-video'
    },
  ];

  return (
    <div className="flex-1 flex items-center justify-center p-8" data-testid="empty-state">
      <div className="max-w-4xl w-full text-center space-y-12">
        {/* Avatar & Greeting */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="space-y-6"
        >
          <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-primary via-secondary to-accent flex items-center justify-center">
            <Sparkles size={40} className="text-background" />
          </div>
          
          <div>
            <h1 className="font-heading text-5xl lg:text-6xl font-light text-primary tracking-tighter mb-4">
              Hello, I'm Lyra
            </h1>
            <p className="text-lg text-textSecondary font-body max-w-2xl mx-auto leading-relaxed">
              I'm your advanced AI assistant with creative powers. I can chat, generate stunning images, create videos, and bring your ideas to life. How can I help you today?
            </p>
          </div>
        </motion.div>

        {/* Suggestions */}
        <div className="grid md:grid-cols-3 gap-6">
          {suggestions.map((suggestion, index) => (
            <motion.button
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + index * 0.1 }}
              onClick={() => suggestion.action(suggestion.prompt)}
              className="p-6 bg-surface border border-borderLight rounded-2xl hover:bg-surfaceElevated hover:border-primary/30 transition-all text-left group hover:-translate-y-1"
              data-testid={suggestion.testId}
            >
              <div className="w-12 h-12 rounded-xl bg-surfaceElevated border border-borderLight flex items-center justify-center mb-4 group-hover:border-primary/30 transition-colors">
                <suggestion.icon size={24} className="text-primary" />
              </div>
              <h3 className="font-body font-medium text-textPrimary mb-2">
                {suggestion.title}
              </h3>
              <p className="text-sm text-textSecondary font-body leading-relaxed">
                {suggestion.description}
              </p>
            </motion.button>
          ))}
        </div>

        {/* Bottom hint */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="text-xs text-textSecondary font-body"
        >
          Click the <Sparkles className="inline w-4 h-4 mx-1" /> icon in the input bar to see more generation options
        </motion.p>
      </div>
    </div>
  );
};

export default EmptyState;