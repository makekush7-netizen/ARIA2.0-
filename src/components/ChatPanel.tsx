import React, { useState, useRef, useEffect } from 'react';
import type { Message } from '../hooks/useApi';

const fmt = (d: Date) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const ChatPanel = ({
  messages,
  isThinking,
  onSendMessage,
}: {
  messages: Message[];
  isThinking: boolean;
  onSendMessage: (msg: string) => void;
}) => {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleSend = () => {
    if (!input.trim()) return;
    onSendMessage(input.trim());
    setInput('');
  };

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <div className="chat-header-left">
          <div className="chat-header-title">ARIA</div>
          <div className="chat-online">
            <span className="online-dot" />
            <span>Online · Always here to help</span>
          </div>
        </div>
        <button className="chat-menu-btn">···</button>
      </div>

      <div className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`msg-row ${msg.role === 'user' ? 'user' : 'agent'}`}>
            {msg.role === 'model' && <div className="agent-avatar-icon">A</div>}
            <div>
              <div className={`bubble ${msg.role === 'user' ? 'user' : msg.role === 'system' ? 'system' : 'agent'}`}>
                <div dangerouslySetInnerHTML={{ __html: msg.content }} />
              </div>
              {msg.role !== 'system' && (
                <div className="bubble-time">{fmt(new Date())}</div>
              )}
            </div>
          </div>
        ))}

        {isThinking && (
          <div className="msg-row agent">
            <div className="agent-avatar-icon">A</div>
            <div className="typing-indicator">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-area">
        <input
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Type a message…"
        />
        <button className="chat-send-btn" onClick={handleSend}>
          ➤
        </button>
      </div>
    </div>
  );
};
