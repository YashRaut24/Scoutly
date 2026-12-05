import React, { useState } from 'react';
import { ArrowRight, Zap, FileText } from 'lucide-react';
import './ResearchForm.css';

export default function ResearchForm({ onSubmit, isLoading }) {
  const [prompt, setPrompt] = useState('');
  const [depth, setDepth] = useState('quick');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;
    onSubmit(prompt, depth);
  };

  return (
    <div className="research-form-container">
      <form onSubmit={handleSubmit} className="research-form">
        <div className="form-controls-bar">
          <div className="depth-selector">
            <button
              type="button"
              className={`depth-btn ${depth === 'quick' ? 'active' : ''}`}
              onClick={() => setDepth('quick')}
            >
              <Zap size={14} /> Quick Summary
            </button>
            <button
              type="button"
              className={`depth-btn ${depth === 'deep' ? 'active' : ''}`}
              onClick={() => setDepth('deep')}
            >
              <FileText size={14} /> Deep Dive
            </button>
          </div>
        </div>

        <div className="input-row">
          <input
            type="text"
            className="research-input"
            placeholder="Ask Scoutly to research any topic..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isLoading}
          />
          <button type="submit" className="submit-btn" disabled={isLoading || !prompt.trim()}>
            <span>{isLoading ? 'Researching...' : 'Start Research'}</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}
