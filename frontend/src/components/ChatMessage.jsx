import React from 'react';
import { Download, User, Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChatMessage = ({ message }) => {
  const isUser = message.role === 'user';

  const downloadMedia = async () => {
    try {
      const response = await axios.get(`${API}/media/download/${message.id}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      const extension = message.media_type === 'video' ? 'mp4' : message.media_type === '3d' ? 'glb' : 'png';
      link.setAttribute('download', `lyra_${message.id}.${extension}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Download started!');
    } catch (error) {
      console.error('Error downloading media:', error);
      toast.error('Failed to download media');
    }
  };

  return (
    <div
      className={`flex items-start space-x-4 ${
        isUser ? 'justify-end' : 'justify-start'
      }`}
      data-testid={`message-${message.id}`}
    >
      {!isUser && (
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center flex-shrink-0">
          <Sparkles size={20} className="text-background" />
        </div>
      )}

      <div
        className={`max-w-2xl rounded-2xl p-6 ${
          isUser
            ? 'bg-surfaceElevated border border-borderLight'
            : 'bg-surface border border-borderLight'
        }`}
      >
        <div className="font-body text-base leading-relaxed text-textPrimary whitespace-pre-wrap">
          {message.content}
        </div>

        {message.media_type && message.media_data && (
          <div className="mt-4">
            {message.media_type === 'image' && (
              <div className="relative group" data-testid="message-image">
                <img
                  src={`data:image/png;base64,${message.media_data}`}
                  alt="Generated"
                  className="rounded-xl w-full border border-borderLight"
                />
                <Button
                  onClick={downloadMedia}
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 backdrop-blur-sm hover:bg-background border border-borderLight"
                  size="sm"
                  data-testid="download-image-button"
                >
                  <Download size={16} />
                </Button>
              </div>
            )}

            {message.media_type === 'video' && (
              <div className="relative group" data-testid="message-video">
                <video
                  controls
                  className="rounded-xl w-full border border-borderLight"
                  src={`data:video/mp4;base64,${message.media_data}`}
                />
                <Button
                  onClick={downloadMedia}
                  className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm hover:bg-background border border-borderLight"
                  size="sm"
                  data-testid="download-video-button"
                >
                  <Download size={16} />
                </Button>
              </div>
            )}

            {message.media_type === '3d' && (
              <div className="relative group" data-testid="message-3d">
                <div className="rounded-xl border border-borderLight bg-surfaceElevated p-8 text-center">
                  <p className="text-textSecondary mb-4 font-body">3D Model Generated</p>
                  <Button
                    onClick={downloadMedia}
                    className="bg-primary hover:bg-primary/90 text-background font-body"
                    data-testid="download-3d-button"
                  >
                    <Download size={16} className="mr-2" />
                    Download 3D Model
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-2 text-xs text-textSecondary font-body">
          {new Date(message.timestamp).toLocaleTimeString()}
        </div>
      </div>

      {isUser && (
        <div className="w-10 h-10 rounded-full bg-surfaceElevated border border-borderLight flex items-center justify-center flex-shrink-0">
          <User size={20} className="text-textPrimary" />
        </div>
      )}
    </div>
  );
};

export default ChatMessage;