import React, { useState } from 'react';

const NUM_BARS = 40;

export const VoiceBar = ({
  isRecording,
  onMicToggle,
  onSendMessage,
  agentState,
}: {
  isRecording: boolean;
  onMicToggle: () => void;
  onSendMessage: (msg: string) => void;
  agentState: 'idle' | 'listening' | 'thinking' | 'speaking';
}) => {
  const [showTextInput, setShowTextInput] = useState(false);
  const [textInput, setTextInput] = useState('');
  
  // Use a pseudo-random animated waveform for visual feedback
  const bars = Array.from({ length: NUM_BARS }, () => Math.random() * 20 + 8);

  const handleTextSend = () => {
    if (!textInput.trim()) return;
    onSendMessage(textInput.trim());
    setTextInput('');
    setShowTextInput(false);
  };

  const isActive = isRecording || agentState === 'speaking';

  return (
    <div className="voice-bar">
      <div className="vb-label">
        <div className="vb-label-title">Voice Mode</div>
        <div className={`vb-label-status ${isActive ? '' : 'inactive'}`}>
          {isActive ? 'Active' : 'Inactive'}
        </div>
      </div>

      <div className="vb-center">
        <div className={`waveform ${isRecording ? 'active' : ''}`}>
          {bars.slice(0, NUM_BARS / 2).map((h, i) => (
            <div
              key={i}
              className="wave-bar"
              style={{
                height: `${h}px`,
                animationDelay: `${i * 0.04}s`,
                animationDuration: isRecording ? '0s' : '2s',
              }}
            />
          ))}
        </div>

        <button className={`mic-btn ${isRecording ? 'recording' : ''}`} onClick={onMicToggle}>
          <svg viewBox="0 0 24 24">
            <path d="M12 2c-1.7 0-3 1.3-3 3v7c0 1.7 1.3 3 3 3s3-1.3 3-3V5c0-1.7-1.3-3-3-3zm5 10c0 2.8-2.2 5-5 5s-5-2.2-5-5H5c0 3.5 2.6 6.4 6 6.9V22h2v-3.1c3.4-.5 6-3.4 6-6.9h-2z" />
          </svg>
        </button>

        <div className={`waveform ${isRecording ? 'active' : ''}`}>
          {bars.slice(NUM_BARS / 2).map((h, i) => (
            <div
              key={i}
              className="wave-bar"
              style={{
                height: `${h}px`,
                animationDelay: `${(NUM_BARS / 2 - i) * 0.04}s`,
                animationDuration: isRecording ? '0s' : '2s',
              }}
            />
          ))}
        </div>
      </div>

      <div className="vb-hint" style={{ cursor: 'pointer' }} onClick={() => setShowTextInput((v) => !v)}>
        Press to speak
        <br />
        or <span style={{ color: 'var(--gold)' }}>type a message</span>
      </div>

      {showTextInput && (
        <div className="vb-text-input-wrap">
          <input
            className="vb-text-input"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleTextSend()}
            placeholder="Type your message…"
            autoFocus
          />
          <button className="vb-text-send" onClick={handleTextSend}>
            Send
          </button>
        </div>
      )}
    </div>
  );
};
