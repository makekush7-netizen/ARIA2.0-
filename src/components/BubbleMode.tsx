import React, { useState } from 'react';
import type { Message } from '../hooks/useApi';

const ORB_STATES = {
  idle: { bg: 'radial-gradient(circle at 35% 35%, #6b93cc, #4a6fa5)', shadow: 'rgba(74,111,165,0.6)', label: 'Idle' },
  listening: { bg: 'radial-gradient(circle at 35% 35%, #38d5e8, #06b6d4)', shadow: 'rgba(6,182,212,0.65)', label: 'Listening…' },
  thinking: { bg: 'radial-gradient(circle at 35% 35%, #a078e8, #7c3aed)', shadow: 'rgba(124,58,237,0.65)', label: 'Thinking…' },
  speaking: { bg: 'radial-gradient(circle at 35% 35%, #e8c06a, #c9a84c)', shadow: 'rgba(201,168,76,0.7)', label: 'Speaking…' },
};

export const BubbleMode = ({
  messages,
  agentState,
  isRecording,
  onMicToggle,
  onClose,
}: {
  messages: Message[];
  agentState: 'idle' | 'listening' | 'thinking' | 'speaking';
  isRecording: boolean;
  onMicToggle: () => void;
  onClose: () => void;
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const state = ORB_STATES[agentState] || ORB_STATES.idle;
  const recentMsgs = messages.slice(-5);
  
  // Use a pseudo-random scale when recording for visual feedback
  const orbScale = isRecording ? 1.05 : 1;

  return (
    <div className="bubble-mode">
      <button className="bubble-close" onClick={onClose}>
        ✕
      </button>

      <div
        className={`bubble-orb ${agentState}`}
        style={{
          background: state.bg,
          boxShadow: `0 0 50px ${state.shadow}, 0 0 100px ${state.shadow}40`,
          transform: `scale(${orbScale})`,
        }}
        onClick={onMicToggle}
        title="Click to speak"
      />

      <div className="bubble-state-label">{state.label}</div>

      <button className="drawer-toggle" onClick={() => setDrawerOpen((v) => !v)}>
        {drawerOpen ? '▼ Hide chat' : '▲ Show recent messages'}
      </button>

      <div className={`bubble-drawer ${drawerOpen ? 'open' : ''}`}>
        <div className="drawer-handle" />
        {recentMsgs.map((m, i) => (
          <div
            key={i}
            style={{
              marginBottom: 10,
              padding: '8px 12px',
              background: m.role === 'user' ? 'var(--gold-dim)' : 'rgba(255,255,255,0.05)',
              borderRadius: 10,
              fontSize: 13,
              color: 'var(--text)',
            }}
          >
            <span style={{ color: 'var(--text-sec)', fontSize: 11, marginRight: 8 }}>
              {m.role === 'user' ? 'You' : 'ARIA'}
            </span>
            <span dangerouslySetInnerHTML={{ __html: m.content }} />
          </div>
        ))}
      </div>
    </div>
  );
};
