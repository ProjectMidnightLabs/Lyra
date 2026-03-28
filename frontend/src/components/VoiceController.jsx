import React, { useState, useEffect } from 'react';
import * as Tone from 'tone';
import { Volume2, VolumeX, Mic, MicOff } from 'lucide-react';
import { Button } from './ui/button';
import { toast } from 'sonner';

const VoiceController = ({ onVoiceInput, autoSpeak = false }) => {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [recognition, setRecognition] = useState(null);
  const [synth, setSynth] = useState(null);

  useEffect(() => {
    // Initialize Web Speech API
    if ('webkitSpeechRecognition' in window) {
      const recognition = new window.webkitSpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-AU'; // Australian English

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        onVoiceInput(transcript);
        toast.success('Voice captured!');
        setIsListening(false);
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        toast.error('Voice input failed');
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      setRecognition(recognition);
    }

    // Initialize Speech Synthesis
    if ('speechSynthesis' in window) {
      setSynth(window.speechSynthesis);
    }
  }, []);

  const startListening = () => {
    if (recognition) {
      recognition.start();
      setIsListening(true);
      toast.info('Listening...');
    } else {
      toast.error('Voice input not supported in this browser');
    }
  };

  const stopListening = () => {
    if (recognition) {
      recognition.stop();
      setIsListening(false);
    }
  };

  const speak = (text, voice = 'female') => {
    if (synth && text) {
      synth.cancel(); // Cancel any ongoing speech
      
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Get available voices
      const voices = synth.getVoices();
      
      // Try to find Australian English voice
      let selectedVoice = voices.find(v => 
        v.lang === 'en-AU' && (voice === 'female' ? v.name.includes('Female') : v.name.includes('Male'))
      );
      
      // Fallback to any English voice
      if (!selectedVoice) {
        selectedVoice = voices.find(v => v.lang.startsWith('en'));
      }
      
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
      
      utterance.rate = 1.0;
      utterance.pitch = voice === 'female' ? 1.1 : 0.9;
      utterance.volume = 1.0;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => {
        setIsSpeaking(false);
        toast.error('Speech synthesis failed');
      };

      synth.speak(utterance);
    }
  };

  const stopSpeaking = () => {
    if (synth) {
      synth.cancel();
      setIsSpeaking(false);
    }
  };

  return {
    isListening,
    isSpeaking,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    VoiceButton: () => (
      <Button
        onClick={isListening ? stopListening : startListening}
        className={`neon-border ${
          isListening 
            ? 'bg-primary/30 shadow-neon-pink' 
            : 'bg-surface/80 hover:shadow-neon-green'
        } text-neonGreen rounded-xl transition-all`}
        data-testid="voice-input-button"
      >
        {isListening ? <MicOff size={20} /> : <Mic size={20} />}
      </Button>
    ),
    SpeakButton: ({ onClick }) => (
      <Button
        onClick={onClick}
        className={`neon-border ${
          isSpeaking 
            ? 'bg-primary/30 shadow-neon-pink' 
            : 'bg-surface/80 hover:shadow-neon-green'
        } text-neonGreen rounded-xl transition-all`}
        data-testid="voice-output-button"
      >
        {isSpeaking ? <VolumeX size={20} /> : <Volume2 size={20} />}
      </Button>
    )
  };
};

export default VoiceController;