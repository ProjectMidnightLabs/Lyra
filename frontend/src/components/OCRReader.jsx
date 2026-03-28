import React, { useState, useEffect } from 'react';
import Tesseract from 'tesseract.js';
import { Upload, Loader, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';

const OCRReader = ({ onTextExtracted }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleImageUpload = async (file) => {
    if (!file) return;

    setIsProcessing(true);
    setProgress(0);

    try {
      const result = await Tesseract.recognize(
        file,
        'eng',
        {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              setProgress(Math.round(m.progress * 100));
            }
          }
        }
      );

      const extractedText = result.data.text;
      
      if (extractedText.trim()) {
        onTextExtracted(extractedText);
        toast.success('Text extracted from image!');
      } else {
        toast.error('No text found in image');
      }
    } catch (error) {
      console.error('OCR Error:', error);
      toast.error('Failed to extract text');
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  return (
    <div className="relative">
      {isProcessing && (
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center rounded-xl">
          <div className="text-center space-y-3">
            <Loader className="animate-spin text-primary mx-auto" size={32} />
            <p className="text-neonGreen font-body text-sm">Reading your notes... {progress}%</p>
            <div className="w-48 h-2 bg-surface rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-primary to-neonGreen transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export { OCRReader };