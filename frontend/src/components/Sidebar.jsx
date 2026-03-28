import React from 'react';
import { motion } from 'framer-motion';
import { Plus, MessageCircle, Settings, Menu, X, Brain } from 'lucide-react';
import { Button } from './ui/button';

const Sidebar = ({ sessions, currentSession, onSessionSelect, onNewChat, onOpenPersonality, onOpenMemory, isOpen, onToggle }) => {
  return (
    <>
      {/* Mobile toggle button */}
      <button
        onClick={onToggle}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-surface border border-borderLight text-textPrimary"
        data-testid="sidebar-toggle"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <motion.div
        initial={false}
        animate={{ x: isOpen ? 0 : -300 }}
        className="fixed lg:relative w-72 h-screen bg-surface border-r border-borderLight flex flex-col z-40"
        data-testid="sidebar"
      >
        {/* Header */}
        <div className="p-6 border-b border-borderLight">
          <h1 className="font-heading text-3xl font-light text-primary tracking-tight" data-testid="app-title">
            Lyra
          </h1>
          <p className="text-xs text-textSecondary mt-1 font-body">Ultra-Advanced AI Assistant</p>
        </div>

        {/* New Chat Button */}
        <div className="p-4">
          <Button
            onClick={onNewChat}
            className="w-full bg-primary hover:bg-primary/90 text-background font-body font-medium rounded-xl py-6 transition-all hover:-translate-y-0.5"
            data-testid="new-chat-button"
          >
            <Plus className="mr-2" size={18} />
            New Chat
          </Button>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto px-4 space-y-2">
          {sessions.map((session) => (
            <button
              key={session.id}
              onClick={() => onSessionSelect(session)}
              className={`w-full text-left p-3 rounded-lg transition-all font-body ${
                currentSession?.id === session.id
                  ? 'bg-surfaceElevated border border-primary/20 text-textPrimary'
                  : 'hover:bg-surfaceElevated/50 text-textSecondary hover:text-textPrimary border border-transparent'
              }`}
              data-testid={`session-${session.id}`}
            >
              <div className="flex items-center space-x-2">
                <MessageCircle size={16} className="flex-shrink-0" />
                <span className="truncate text-sm">{session.title}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Bottom Actions */}
        <div className="p-4 border-t border-borderLight space-y-2">
          <Button
            onClick={onOpenMemory}
            variant="outline"
            className="w-full border-borderLight hover:bg-surfaceElevated hover:border-secondary/30 text-textPrimary font-body rounded-xl py-5 transition-all"
            data-testid="memory-panel-button"
          >
            <Brain className="mr-2" size={18} />
            Memory System
          </Button>
          <Button
            onClick={onOpenPersonality}
            variant="outline"
            className="w-full border-borderLight hover:bg-surfaceElevated hover:border-primary/30 text-textPrimary font-body rounded-xl py-5 transition-all"
            data-testid="personality-settings-button"
          >
            <Settings className="mr-2" size={18} />
            Advanced Settings
          </Button>
        </div>
      </motion.div>

      {/* Mobile overlay */}
      {isOpen && (
        <div
          onClick={onToggle}
          className="lg:hidden fixed inset-0 bg-background/80 backdrop-blur-sm z-30"
        />
      )}
    </>
  );
};

export default Sidebar;