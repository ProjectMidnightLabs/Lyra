import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Brain } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Slider } from './ui/slider';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MemoryPanel = ({ isOpen, onClose }) => {
  const [memories, setMemories] = useState([]);
  const [newMemory, setNewMemory] = useState({
    content: '',
    category: 'fact',
    importance: 5
  });

  useEffect(() => {
    if (isOpen) {
      loadMemories();
    }
  }, [isOpen]);

  const loadMemories = async () => {
    try {
      const response = await axios.get(`${API}/memories`);
      setMemories(response.data);
    } catch (error) {
      console.error('Error loading memories:', error);
      toast.error('Failed to load memories');
    }
  };

  const addMemory = async () => {
    if (!newMemory.content.trim()) {
      toast.error('Please enter memory content');
      return;
    }

    try {
      await axios.post(`${API}/memories`, newMemory);
      toast.success('Memory added');
      setNewMemory({ content: '', category: 'fact', importance: 5 });
      loadMemories();
    } catch (error) {
      console.error('Error adding memory:', error);
      toast.error('Failed to add memory');
    }
  };

  const deleteMemory = async (memoryId) => {
    try {
      await axios.delete(`${API}/memories/${memoryId}`);
      toast.success('Memory deleted');
      loadMemories();
    } catch (error) {
      console.error('Error deleting memory:', error);
      toast.error('Failed to delete memory');
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      fact: 'border-blue-500/30 bg-blue-500/10',
      preference: 'border-purple-500/30 bg-purple-500/10',
      context: 'border-green-500/30 bg-green-500/10',
      insight: 'border-yellow-500/30 bg-yellow-500/10',
      project: 'border-pink-500/30 bg-pink-500/10'
    };
    return colors[category] || 'border-borderLight bg-surfaceElevated';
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
            data-testid="memory-overlay"
          />

          {/* Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-surface border-l border-borderLight shadow-2xl z-50 overflow-y-auto"
            data-testid="memory-panel"
          >
            {/* Header */}
            <div className="sticky top-0 p-6 border-b border-borderLight backdrop-blur-xl bg-surface/90 flex items-center justify-between">
              <div>
                <h2 className="font-heading text-2xl font-light text-primary tracking-tight flex items-center">
                  <Brain className="mr-2" size={24} />
                  Memory System
                </h2>
                <p className="text-xs text-textSecondary mt-1 font-body">Lyra's persistent memory across all conversations</p>
              </div>
              <button
                onClick={onClose}
                className="text-textSecondary hover:text-textPrimary transition-colors"
                data-testid="close-memory-button"
              >
                <X size={24} />
              </button>
            </div>

            {/* Add New Memory */}
            <div className="p-6 border-b border-borderLight space-y-4 bg-surfaceElevated/30">
              <h3 className="text-sm font-body font-medium text-textPrimary">Add New Memory</h3>
              
              <div className="space-y-3">
                <div>
                  <Label className="text-textSecondary font-body text-xs">Memory Content</Label>
                  <Input
                    value={newMemory.content}
                    onChange={(e) => setNewMemory({ ...newMemory, content: e.target.value })}
                    placeholder="E.g., User is working on a fusion reactor project"
                    className="bg-surface border-borderLight text-textPrimary font-body mt-1"
                    data-testid="memory-input"
                  />
                </div>

                <div>
                  <Label className="text-textSecondary font-body text-xs">Category</Label>
                  <Select
                    value={newMemory.category}
                    onValueChange={(value) => setNewMemory({ ...newMemory, category: value })}
                  >
                    <SelectTrigger className="bg-surface border-borderLight text-textPrimary font-body mt-1" data-testid="category-selector">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-surfaceElevated border-borderLight">
                      <SelectItem value="fact" className="text-textPrimary font-body">Fact</SelectItem>
                      <SelectItem value="preference" className="text-textPrimary font-body">Preference</SelectItem>
                      <SelectItem value="context" className="text-textPrimary font-body">Context</SelectItem>
                      <SelectItem value="insight" className="text-textPrimary font-body">Insight</SelectItem>
                      <SelectItem value="project" className="text-textPrimary font-body">Project</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-textSecondary font-body text-xs">Importance</Label>
                    <span className="text-xs text-primary font-mono">{newMemory.importance}/10</span>
                  </div>
                  <Slider
                    value={[newMemory.importance]}
                    onValueChange={(value) => setNewMemory({ ...newMemory, importance: value[0] })}
                    min={1}
                    max={10}
                    step={1}
                    className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
                    data-testid="importance-slider"
                  />
                </div>

                <Button
                  onClick={addMemory}
                  className="w-full bg-primary hover:bg-primary/90 text-background font-body rounded-xl"
                  data-testid="add-memory-button"
                >
                  <Plus size={16} className="mr-2" />
                  Add Memory
                </Button>
              </div>
            </div>

            {/* Memory List */}
            <div className="p-6 space-y-3">
              <h3 className="text-sm font-body font-medium text-textPrimary mb-4">
                Stored Memories ({memories.length})
              </h3>

              {memories.length === 0 ? (
                <div className="text-center py-8 text-textSecondary font-body text-sm">
                  No memories stored yet. Add memories to help Lyra remember important information.
                </div>
              ) : (
                <div className="space-y-3">
                  {memories.map((memory) => (
                    <motion.div
                      key={memory.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-4 rounded-xl border ${getCategoryColor(memory.category)} transition-all`}
                      data-testid={`memory-${memory.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <span className="text-xs font-mono text-primary uppercase">{memory.category}</span>
                            <span className="text-xs text-textSecondary">•</span>
                            <span className="text-xs text-textSecondary">Priority: {memory.importance}/10</span>
                          </div>
                          <p className="text-sm text-textPrimary font-body">{memory.content}</p>
                          <div className="mt-2 text-xs text-textSecondary font-body">
                            Accessed {memory.access_count} times
                          </div>
                        </div>
                        <button
                          onClick={() => deleteMemory(memory.id)}
                          className="ml-2 text-textSecondary hover:text-destructive transition-colors"
                          data-testid={`delete-memory-${memory.id}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Info */}
            <div className="sticky bottom-0 p-6 border-t border-borderLight backdrop-blur-xl bg-surface/90">
              <p className="text-xs text-textSecondary font-body text-center">
                Lyra automatically recalls relevant memories during conversations
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default MemoryPanel;