import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './Sidebar';
import ChatMessage from './ChatMessage';
import InputBar from './InputBar';
import PersonalityPanel from './PersonalityPanel';
import EmptyState from './EmptyState';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChatInterface = () => {
  const [sessions, setSessions] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showPersonality, setShowPersonality] = useState(false);
  const [personality, setPersonality] = useState({
    creativity_level: 0.7,
    honesty_level: 1.0,
    free_thinker_mode: false,
    tone: 'feminine',
    custom_instructions: '',
    temperature: 0.8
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

  const sendMessage = async (message) => {
    if (!currentSession) {
      await createNewSession();
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(`${API}/chat/message`, {
        session_id: currentSession.id,
        message,
        personality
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

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar
        sessions={sessions}
        currentSession={currentSession}
        onSessionSelect={setCurrentSession}
        onNewChat={createNewSession}
        onOpenPersonality={() => setShowPersonality(true)}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      <div className="flex-1 flex flex-col relative">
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
          onSendMessage={sendMessage}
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
    </div>
  );
};

export default ChatInterface;