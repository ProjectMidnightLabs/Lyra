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
                  Advanced Settings
                </h2>
                <p className="text-xs text-textSecondary mt-1 font-body">Configure Lyra's supreme intelligence</p>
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
                  step={0.05}
                  className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
                  data-testid="creativity-slider"
                />
                <p className="text-xs text-textSecondary font-body">Higher = more creative, unconventional, visionary ideas</p>
              </div>

              {/* Temperature Slider */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-textPrimary font-body font-medium">Response Variability</Label>
                  <span className="text-sm text-primary font-mono">{settings.temperature.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.temperature]}
                  onValueChange={(value) => setSettings({ ...settings, temperature: value[0] })}
                  min={0}
                  max={1.5}
                  step={0.05}
                  className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
                  data-testid="temperature-slider"
                />
                <p className="text-xs text-textSecondary font-body">Higher = more diverse and unexpected responses</p>
              </div>

              {/* Max Tokens Slider */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-textPrimary font-body font-medium">Response Length</Label>
                  <span className="text-sm text-primary font-mono">{settings.max_tokens}</span>
                </div>
                <Slider
                  value={[settings.max_tokens]}
                  onValueChange={(value) => setSettings({ ...settings, max_tokens: value[0] })}
                  min={1000}
                  max={8000}
                  step={500}
                  className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
                  data-testid="max-tokens-slider"
                />
                <p className="text-xs text-textSecondary font-body">Higher = ultra-detailed, comprehensive responses</p>
              </div>

              {/* Advanced Modes */}
              <div className="space-y-4 pt-4 border-t border-borderLight">
                <h3 className="text-sm font-body font-medium text-textPrimary">Advanced Modes</h3>
                
                {/* Free Thinker Mode */}
                <div className="flex items-center justify-between p-4 bg-surfaceElevated rounded-xl border border-borderLight">
                  <div className="space-y-1">
                    <Label className="text-textPrimary font-body font-medium">Free Thinker Mode</Label>
                    <p className="text-xs text-textSecondary font-body">Unrestricted thinking, explore all possibilities</p>
                  </div>
                  <Switch
                    checked={settings.free_thinker_mode}
                    onCheckedChange={(checked) => setSettings({ ...settings, free_thinker_mode: checked })}
                    className="data-[state=checked]:bg-primary"
                    data-testid="free-thinker-switch"
                  />
                </div>

                {/* Unconventional Thinking */}
                <div className="flex items-center justify-between p-4 bg-surfaceElevated rounded-xl border border-borderLight">
                  <div className="space-y-1">
                    <Label className="text-textPrimary font-body font-medium">Unconventional Thinking</Label>
                    <p className="text-xs text-textSecondary font-body">Radical, boundary-pushing ideas</p>
                  </div>
                  <Switch
                    checked={settings.unconventional_thinking}
                    onCheckedChange={(checked) => setSettings({ ...settings, unconventional_thinking: checked })}
                    className="data-[state=checked]:bg-primary"
                    data-testid="unconventional-switch"
                  />
                </div>

                {/* Technical Depth */}
                <div className="flex items-center justify-between p-4 bg-surfaceElevated rounded-xl border border-borderLight">
                  <div className="space-y-1">
                    <Label className="text-textPrimary font-body font-medium">Maximum Technical Depth</Label>
                    <p className="text-xs text-textSecondary font-body">Equations, specs, engineering details</p>
                  </div>
                  <Switch
                    checked={settings.technical_depth}
                    onCheckedChange={(checked) => setSettings({ ...settings, technical_depth: checked })}
                    className="data-[state=checked]:bg-primary"
                    data-testid="technical-depth-switch"
                  />
                </div>

                {/* Ultra Detailed Mode */}
                <div className="flex items-center justify-between p-4 bg-surfaceElevated rounded-xl border border-borderLight">
                  <div className="space-y-1">
                    <Label className="text-textPrimary font-body font-medium">Ultra-Detailed Mode</Label>
                    <p className="text-xs text-textSecondary font-body">Exhaustive, comprehensive responses</p>
                  </div>
                  <Switch
                    checked={settings.ultra_detailed_mode}
                    onCheckedChange={(checked) => setSettings({ ...settings, ultra_detailed_mode: checked })}
                    className="data-[state=checked]:bg-primary"
                    data-testid="ultra-detailed-switch"
                  />
                </div>

                {/* Immersive Roleplay */}
                <div className="flex items-center justify-between p-4 bg-surfaceElevated rounded-xl border border-borderLight">
                  <div className="space-y-1">
                    <Label className="text-textPrimary font-body font-medium">Immersive Roleplay</Label>
                    <p className="text-xs text-textSecondary font-body">*Actions*, scenes, character embodiment</p>
                  </div>
                  <Switch
                    checked={settings.immersive_roleplay}
                    onCheckedChange={(checked) => setSettings({ ...settings, immersive_roleplay: checked })}
                    className="data-[state=checked]:bg-primary"
                    data-testid="roleplay-switch"
                  />
                </div>

                {/* Vision Analysis */}
                <div className="flex items-center justify-between p-4 bg-surfaceElevated rounded-xl border border-borderLight">
                  <div className="space-y-1">
                    <Label className="text-textPrimary font-body font-medium">Deep Vision Analysis</Label>
                    <p className="text-xs text-textSecondary font-body">Detailed image/screenshot analysis</p>
                  </div>
                  <Switch
                    checked={settings.vision_analysis}
                    onCheckedChange={(checked) => setSettings({ ...settings, vision_analysis: checked })}
                    className="data-[state=checked]:bg-primary"
                    data-testid="vision-switch"
                  />
                </div>
              </div>

              {/* Custom Instructions */}
              <div className="space-y-3">
                <Label className="text-textPrimary font-body font-medium">Custom Instructions</Label>
                <Textarea
                  value={settings.custom_instructions}
                  onChange={(e) => setSettings({ ...settings, custom_instructions: e.target.value })}
                  placeholder="Add specific directives for Lyra's behavior, expertise focus, or communication style..."
                  className="bg-surfaceElevated border-borderLight text-textPrimary placeholder-textSecondary font-body min-h-[120px] resize-none"
                  data-testid="custom-instructions-input"
                />
                <p className="text-xs text-textSecondary font-body">These instructions shape all conversations</p>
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