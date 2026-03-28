import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './Sidebar';
import ChatMessage from './ChatMessage';
import InputBar from './InputBar';
import PersonalityPanel from './PersonalityPanel';
import MemoryPanel from './MemoryPanel';
import EmptyState from './EmptyState';
import { toast } from 'sonner';
import { Share2 } from 'lucide-react';
import { Button } from './ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChatInterface = () => {
  const [sessions, setSessions] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showPersonality, setShowPersonality] = useState(false);
  const [showMemory, setShowMemory] = useState(false);
  const [personality, setPersonality] = useState({
    creativity_level: 0.9,
    honesty_level: 1.0,
    free_thinker_mode: true,
    unconventional_thinking: true,
    technical_depth: true,
    tone: 'feminine',
    custom_instructions: '',
    temperature: 0.95
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    loadSessions();
    loadPersonality();
  }, []);

  useEffect(() => {
    if (currentSession) {
      loadMessages(currentSession.id);
    }
  }, [currentSession]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadSessions = async () => {
    try {
      const response = await axios.get(`${API}/chat/sessions`);
      setSessions(response.data);
      if (response.data.length > 0 && !currentSession) {
        setCurrentSession(response.data[0]);
      }
    } catch (error) {
      console.error('Error loading sessions:', error);
    }
  };

  const loadMessages = async (sessionId) => {
    try {
      const response = await axios.get(`${API}/chat/messages/${sessionId}`);
      setMessages(response.data);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const loadPersonality = async () => {
    try {
      const response = await axios.get(`${API}/personality`);
      setPersonality(response.data);
    } catch (error) {
      console.error('Error loading personality:', error);
    }
  };

  const createNewSession = async () => {
    try {
      const response = await axios.post(`${API}/chat/session`, { title: 'New Chat' });
      const newSession = response.data;
      setSessions([newSession, ...sessions]);
      setCurrentSession(newSession);
      setMessages([]);
      toast.success('New chat started');
    } catch (error) {
      console.error('Error creating session:', error);
      toast.error('Failed to create new chat');
    }
  };

  const sendMessage = async (message, imageData = null) => {
    if (!currentSession) {
      await createNewSession();
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(`${API}/chat/message`, {
        session_id: currentSession.id,
        message,
        personality,
        image_data: imageData
      });

      await loadMessages(currentSession.id);
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setIsLoading(false);
    }
  };

  const generateImage = async (prompt) => {
    if (!currentSession) {
      await createNewSession();
    }

    setIsLoading(true);
    toast.info('Generating image...');
    try {
      const response = await axios.post(`${API}/chat/generate-image`, {
        session_id: currentSession.id,
        prompt,
        personality
      });

      await loadMessages(currentSession.id);
      toast.success('Image generated!');
    } catch (error) {
      console.error('Error generating image:', error);
      toast.error('Failed to generate image');
    } finally {
      setIsLoading(false);
    }
  };

  const generateVideo = async (prompt, duration = 4) => {
    if (!currentSession) {
      await createNewSession();
    }

    setIsLoading(true);
    toast.info('Generating video... This may take a few minutes');
    try {
      const response = await axios.post(`${API}/chat/generate-video`, {
        session_id: currentSession.id,
        prompt,
        duration,
        size: '1280x720',
        personality
      });

      await loadMessages(currentSession.id);
      toast.success('Video generated!');
    } catch (error) {
      console.error('Error generating video:', error);
      toast.error('Failed to generate video');
    } finally {
      setIsLoading(false);
    }
  };

  const savePersonality = async (newSettings) => {
    try {
      await axios.post(`${API}/personality`, newSettings);
      setPersonality(newSettings);
      toast.success('Personality updated');
    } catch (error) {
      console.error('Error saving personality:', error);
      toast.error('Failed to save personality');
    }
  };

  const shareChat = async () => {
    if (!currentSession) return;
    
    try {
      const response = await axios.post(`${API}/chat/share`, {
        session_id: currentSession.id
      });
      
      const shareUrl = `${window.location.origin}/shared/${response.data.share_id}`;
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Share link copied to clipboard!');
    } catch (error) {
      console.error('Error sharing chat:', error);
      toast.error('Failed to share chat');
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar
        sessions={sessions}
        currentSession={currentSession}
        onSessionSelect={setCurrentSession}
        onNewChat={createNewSession}
        onOpenPersonality={() => setShowPersonality(true)}
        onOpenMemory={() => setShowMemory(true)}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      <div className="flex-1 flex flex-col relative">
        {/* Share button */}
        {currentSession && messages.length > 0 && (
          <div className="absolute top-4 right-4 z-10">
            <Button
              onClick={shareChat}
              variant="outline"
              className="bg-surface/80 backdrop-blur-sm border-borderLight hover:bg-surfaceElevated text-textPrimary rounded-xl"
              data-testid="share-chat-button"
            >
              <Share2 size={16} className="mr-2" />
              Share Chat
            </Button>
          </div>
        )}

        {messages.length === 0 ? (
          <EmptyState
            onStartChat={(message) => sendMessage(message)}
            onGenerateImage={(prompt) => generateImage(prompt)}
            onGenerateVideo={(prompt) => generateVideo(prompt)}
          />
        ) : (
          <div className="flex-1 overflow-y-auto px-4 py-8">
            <div className="max-w-4xl mx-auto space-y-6">
              <AnimatePresence>
                {messages.map((message, index) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <ChatMessage message={message} />
                  </motion.div>
                ))}
              </AnimatePresence>
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center space-x-2 text-primary"
                >
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse-glow"></div>
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse-glow" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse-glow" style={{ animationDelay: '0.4s' }}></div>
                  <span className="ml-2 text-sm font-body">Lyra is thinking...</span>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>
        )}

        <InputBar
          onSendMessage={(msg, img) => sendMessage(msg, img)}
          onGenerateImage={generateImage}
          onGenerateVideo={generateVideo}
          disabled={isLoading}
        />
      </div>

      <PersonalityPanel
        isOpen={showPersonality}
        onClose={() => setShowPersonality(false)}
        personality={personality}
        onSave={savePersonality}
      />

      <MemoryPanel
        isOpen={showMemory}
        onClose={() => setShowMemory(false)}
      />
    </div>
  );
};

export default ChatInterface;