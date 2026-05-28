import React, { useState } from 'react';

export const Onboarding = ({
  visible,
  onSubmit,
}: {
  visible: boolean;
  onSubmit: (name: string, email: string, apiKey: string) => void;
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [apiKey, setApiKey] = useState('');

  if (!visible) return null;

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-card">
        <div>
          <h2>Welcome to ARIA</h2>
          <p>Let's get you set up to automate the boring stuff.</p>
        </div>

        <div className="onboarding-field">
          <label>Your Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Alex"
            autoFocus
          />
        </div>

        <div className="onboarding-field">
          <label>Email Address</label>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@example.com"
          />
        </div>

        <div className="onboarding-field">
          <label>Gemini API Key</label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AI Studio API Key"
          />
        </div>

        <button
          className="onboarding-submit"
          onClick={() => onSubmit(name, email, apiKey)}
          disabled={!name.trim() || !apiKey.trim()}
        >
          Get Started
        </button>
      </div>
    </div>
  );
};
