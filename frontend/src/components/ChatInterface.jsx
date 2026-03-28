import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './Sidebar';
import ChatMessage from './ChatMessage';
import InputBar from './InputBar';
import PersonalityPanel from './PersonalityPanel';
import MemoryPanel from './MemoryPanel';
import AIAvatar from './AIAvatar';
import SacredGeometryBackground from './SacredGeometryBackground';
import VoiceController from './VoiceController';
import { toast } from 'sonner';
import { Share2, Sparkles } from 'lucide-react';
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
  const [isFirstVisit, setIsFirstVisit] = useState(false);
  const [personality, setPersonality] = useState({
    creativity_level: 0.95,
    honesty_level: 1.0,
    free_thinker_mode: true,
    unconventional_thinking: true,
    technical_depth: true,
    ultra_detailed_mode: true,
    immersive_roleplay: false,
    vision_analysis: true,
    nsfw_mode: false,
    tone: 'feminine',
    custom_instructions: '',
    temperature: 0.98,
    max_tokens: 4000
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const messagesEndRef = useRef(null);
  const voiceController = VoiceController({
    onVoiceInput: (text) => sendMessage(text),
    autoSpeak: false
  });

  useEffect(() => {
    const hasVisited = localStorage.getItem('lyra_visited');
    if (!hasVisited) {
      setIsFirstVisit(true);
      localStorage.setItem('lyra_visited', 'true');
    }
    
    loadSessions();
    loadPersonality();
  }, []);

  useEffect(() => {
    if (sessions.length > 0 && !currentSession) {
      if (messages.length === 0) {
        createNewSession();
      } else {
        setCurrentSession(sessions[0]);
      }
    }
  }, [sessions]);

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
      setTimeout(() => sendMessage(message, imageData), 500);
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
      setTimeout(() => generateImage(prompt), 500);
      return;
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
      setTimeout(() => generateVideo(prompt, duration), 500);
      return;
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
    <div className="flex h-screen overflow-hidden bg-background sacred-pattern relative">
      {/* Sacred Geometry Background */}
      <SacredGeometryBackground type="flowerOfLife" />
      
      {isFirstVisit && messages.length === 0 && (
        <div className="absolute inset-0 goddess-bg z-0" />
      )}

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

      <div className="flex-1 flex flex-col relative z-10">
        <div className="absolute top-4 left-4 z-20">
          <AIAvatar isThinking={isLoading} mood={isLoading ? 'thoughtful' : 'neutral'} />
        </div>

        {currentSession && messages.length > 0 && (
          <div className="absolute top-4 right-4 z-10 flex gap-2">
            <voiceController.VoiceButton />
            <Button
              onClick={shareChat}
              className="bg-surface/80 backdrop-blur-sm neon-border hover:shadow-neon-pink text-neonGreen rounded-xl transition-all"
              data-testid="share-chat-button"
            >
              <Share2 size={16} className="mr-2" />
              Share Chat
            </Button>
          </div>
        )}

        {messages.length === 0 && (
          <div className="flex-1 flex items-center justify-center p-8">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-6 max-w-2xl"
            >
              <div className="w-32 h-32 mx-auto">
                <AIAvatar isThinking={false} mood="excited" />
              </div>
              
              <h1 className="font-heading text-5xl lg:text-6xl font-light text-primary tracking-tighter neon-text">
                Welcome to Lyra
              </h1>
              
              <p className="text-lg text-secondary font-body leading-relaxed">
                Ultra-Advanced AI • Vision Analysis • Voice Interaction • Sacred Intelligence
              </p>

              <div className="flex flex-col gap-3 max-w-md mx-auto mt-8">
                <Button
                  onClick={() => sendMessage("Tell me about your capabilities")}
                  className="bg-primary/20 neon-border hover:shadow-neon-pink text-neonGreen font-body rounded-xl py-6 transition-all"
                >
                  <Sparkles className="mr-2" size={18} />
                  Explore My Capabilities
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {messages.length > 0 && (
          <div className="flex-1 overflow-y-auto px-4 py-8 pb-32">
            <div className="max-w-5xl mx-auto space-y-6">
              <AnimatePresence>
                {messages.map((message, index) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <ChatMessage message={message} />
                  </motion.div>
                ))}
              </AnimatePresence>
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center space-x-3 text-primary pl-4"
                >
                  <div className="w-12 h-12">
                    <AIAvatar isThinking={true} mood="thoughtful" />
                  </div>
                  <span className="text-sm font-body neon-text">Lyra is crafting a response...</span>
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