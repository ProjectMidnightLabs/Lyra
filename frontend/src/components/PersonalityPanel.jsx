import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './ui/button';
import { Slider } from './ui/slider';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';

const PersonalityPanel = ({ isOpen, onClose, personality, onSave }) => {
  const [settings, setSettings] = useState(personality);

  useEffect(() => {
    setSettings(personality);
  }, [personality]);

  const handleSave = () => {
    onSave(settings);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
            data-testid="personality-overlay"
          />

          {/* Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-surface border-l border-borderLight shadow-2xl z-50 overflow-y-auto"
            data-testid="personality-panel"
          >
            {/* Header */}
            <div className="sticky top-0 p-6 border-b border-borderLight backdrop-blur-xl bg-surface/90 flex items-center justify-between">
              <div>
                <h2 className="font-heading text-2xl font-light text-primary tracking-tight">
                  Personality & Settings
                </h2>
                <p className="text-xs text-textSecondary mt-1 font-body">Customize how Lyra thinks and responds</p>
              </div>
              <button
                onClick={onClose}
                className="text-textSecondary hover:text-textPrimary transition-colors"
                data-testid="close-personality-button"
              >
                <X size={24} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-8">
              {/* Tone Selector */}
              <div className="space-y-3">
                <Label className="text-textPrimary font-body font-medium">Tone</Label>
                <Select
                  value={settings.tone}
                  onValueChange={(value) => setSettings({ ...settings, tone: value })}
                >
                  <SelectTrigger className="bg-surfaceElevated border-borderLight text-textPrimary font-body" data-testid="tone-selector">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-surfaceElevated border-borderLight">
                    <SelectItem value="feminine" className="text-textPrimary font-body">Feminine & Elegant</SelectItem>
                    <SelectItem value="professional" className="text-textPrimary font-body">Professional</SelectItem>
                    <SelectItem value="casual" className="text-textPrimary font-body">Casual & Friendly</SelectItem>
                    <SelectItem value="playful" className="text-textPrimary font-body">Playful & Energetic</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Creativity Slider */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-textPrimary font-body font-medium">Creativity Level</Label>
                  <span className="text-sm text-primary font-mono">{Math.round(settings.creativity_level * 100)}%</span>
                </div>
                <Slider
                  value={[settings.creativity_level]}
                  onValueChange={(value) => setSettings({ ...settings, creativity_level: value[0] })}
                  min={0}
                  max={1}
                  step={0.1}
                  className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
                  data-testid="creativity-slider"
                />
                <p className="text-xs text-textSecondary font-body">Higher values = more creative and unconventional responses</p>
              </div>

              {/* Honesty Slider */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-textPrimary font-body font-medium">Honesty Level</Label>
                  <span className="text-sm text-primary font-mono">{Math.round(settings.honesty_level * 100)}%</span>
                </div>
                <Slider
                  value={[settings.honesty_level]}
                  onValueChange={(value) => setSettings({ ...settings, honesty_level: value[0] })}
                  min={0}
                  max={1}
                  step={0.1}
                  className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
                  data-testid="honesty-slider"
                />
                <p className="text-xs text-textSecondary font-body">Controls directness and transparency in responses</p>
              </div>

              {/* Temperature Slider */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-textPrimary font-body font-medium">Response Variability</Label>
                  <span className="text-sm text-primary font-mono">{settings.temperature.toFixed(1)}</span>
                </div>
                <Slider
                  value={[settings.temperature]}
                  onValueChange={(value) => setSettings({ ...settings, temperature: value[0] })}
                  min={0}
                  max={1.5}
                  step={0.1}
                  className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
                  data-testid="temperature-slider"
                />
                <p className="text-xs text-textSecondary font-body">Higher values = more diverse and unexpected responses</p>
              </div>

              {/* Free Thinker Mode */}
              <div className="flex items-center justify-between p-4 bg-surfaceElevated rounded-xl border border-borderLight">
                <div className="space-y-1">
                  <Label className="text-textPrimary font-body font-medium">Free Thinker Mode</Label>
                  <p className="text-xs text-textSecondary font-body">Explore ideas from multiple perspectives</p>
                </div>
                <Switch
                  checked={settings.free_thinker_mode}
                  onCheckedChange={(checked) => setSettings({ ...settings, free_thinker_mode: checked })}
                  className="data-[state=checked]:bg-primary"
                  data-testid="free-thinker-switch"
                />
              </div>

              {/* Custom Instructions */}
              <div className="space-y-3">
                <Label className="text-textPrimary font-body font-medium">Custom Instructions</Label>
                <Textarea
                  value={settings.custom_instructions}
                  onChange={(e) => setSettings({ ...settings, custom_instructions: e.target.value })}
                  placeholder="Add any specific instructions or personality traits you'd like Lyra to have..."
                  className="bg-surfaceElevated border-borderLight text-textPrimary placeholder-textSecondary font-body min-h-[120px] resize-none"
                  data-testid="custom-instructions-input"
                />
                <p className="text-xs text-textSecondary font-body">These instructions will be applied to all conversations</p>
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 p-6 border-t border-borderLight backdrop-blur-xl bg-surface/90 flex space-x-3">
              <Button
                onClick={onClose}
                variant="outline"
                className="flex-1 border-borderLight hover:bg-surfaceElevated text-textPrimary font-body rounded-xl"
                data-testid="cancel-personality-button"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                className="flex-1 bg-primary hover:bg-primary/90 text-background font-body font-medium rounded-xl"
                data-testid="save-personality-button"
              >
                Save Changes
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default PersonalityPanel;