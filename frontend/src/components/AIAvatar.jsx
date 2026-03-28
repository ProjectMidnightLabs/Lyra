import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Zap } from 'lucide-react';

const AIAvatar = ({ isThinking = false, mood = 'neutral' }) => {
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    if (isThinking) {
      setPulse(true);
      const interval = setInterval(() => setPulse(p => !p), 1000);
      return () => clearInterval(interval);
    }
    setPulse(false);
  }, [isThinking]);

  const moodColors = {
    neutral: { outer: '#FF00FF', inner: '#00D9FF' },
    excited: { outer: '#00FF00', inner: '#FFD700' },
    thoughtful: { outer: '#FF1493', inner: '#9370DB' },
    creative: { outer: '#FFD700', inner: '#FF00FF' }
  };

  const colors = moodColors[mood] || moodColors.neutral;

  return (
    <motion.div
      className=\"relative w-20 h-20\"
      animate={{
        y: isThinking ? [0, -5, 0] : 0,
      }}
      transition={{
        duration: 2,
        repeat: isThinking ? Infinity : 0,
        ease: \"easeInOut\"
      }}
    >
      {/* Outer glow ring */}
      <motion.div
        className=\"absolute inset-0 rounded-full\"
        style={{
          background: `radial-gradient(circle, ${colors.outer}40, transparent)`,
          filter: 'blur(10px)',
        }}
        animate={{
          scale: pulse ? [1, 1.2, 1] : 1,
          opacity: pulse ? [0.5, 1, 0.5] : 0.5,
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: \"easeInOut\"
        }}
      />

      {/* Main avatar circle */}
      <motion.div
        className=\"absolute inset-2 rounded-full flex items-center justify-center overflow-hidden\"
        style={{
          background: `linear-gradient(135deg, ${colors.outer}, ${colors.inner})`,
          boxShadow: `0 0 30px ${colors.outer}80, inset 0 0 20px ${colors.inner}40`,
        }}
        animate={{
          rotate: isThinking ? 360 : 0,
        }}
        transition={{
          duration: 20,
          repeat: isThinking ? Infinity : 0,
          ease: \"linear\"
        }}
      >
        {/* Sacred geometry pattern */}
        <motion.div
          className=\"absolute inset-0 opacity-30\"
          style={{
            backgroundImage: `url('data:image/svg+xml,%3Csvg width=\"40\" height=\"40\" viewBox=\"0 0 40 40\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cg fill=\"none\" fill-rule=\"evenodd\"%3E%3Cg fill=\"%23FFFFFF\" fill-opacity=\"0.4\"%3E%3Cpath d=\"M0 40L40 0H20L0 20M40 40V20L20 40\"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')`,
          }}
          animate={{
            rotate: isThinking ? -360 : 0,
          }}
          transition={{
            duration: 30,
            repeat: isThinking ? Infinity : 0,
            ease: \"linear\"
          }}
        />

        {/* Center icon */}
        <div className=\"relative z-10\">
          {isThinking ? (
            <Zap className=\"text-white\" size={32} />
          ) : (
            <Sparkles className=\"text-white\" size={32} />
          )}
        </div>
      </motion.div>

      {/* Energy particles */}
      {isThinking && (
        <>
          {[...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              className=\"absolute w-1 h-1 rounded-full\"
              style={{
                background: colors.outer,
                boxShadow: `0 0 4px ${colors.outer}`,
              }}
              animate={{
                x: [0, Math.cos(i * 120 * Math.PI / 180) * 30, 0],
                y: [0, Math.sin(i * 120 * Math.PI / 180) * 30, 0],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.3,
                ease: \"easeInOut\"
              }}
            />
          ))}
        </>
      )}
    </motion.div>
  );
};

export default AIAvatar;
