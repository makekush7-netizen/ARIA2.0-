import React, { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  onClose,
  onSaved,
}) => {
  const { getMemory, updateMemory, clearHistory } = useApi();
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!visible) return;
    setMessage('');
    getMemory()
      .then((data) => {
        setUserName(data.user_name || '');
        setUserEmail(data.user_email || '');
        setGeminiKey(data.gemini_api_key || '');
      })
      .catch((err) => console.error('Error fetching settings:', err));
  }, [visible, getMemory]);

  if (!visible) return null;

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      await updateMemory('user_name', userName.trim());
      await updateMemory('user_email', userEmail.trim());
      await updateMemory('gemini_api_key', geminiKey.trim());
      
      // Also cache in localStorage for instant frontend availability
      localStorage.setItem('aria_name', userName.trim());
      localStorage.setItem('aria_gemini_key', geminiKey.trim());

      setMessage('Settings updated successfully!');
      setTimeout(() => {
        onSaved();
        onClose();
      }, 1000);
    } catch (err: any) {
      setMessage(`Save failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleClearChat = async () => {
    if (window.confirm('Are you sure you want to clear all conversation logs?')) {
      try {
        await clearHistory();
        alert('Chat logs wiped.');
      } catch (err: any) {
        alert(`Clear failed: ${err.message}`);
      }
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <button onClick={onClose} className="modal-close">✕</button>
        <h3 className="modal-title">Settings</h3>

        <div className="modal-fields">
          <div className="modal-field">
            <label className="modal-label">Companion Name</label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="e.g. Kush Yadav"
              className="modal-input"
            />
          </div>

          <div className="modal-field">
            <label className="modal-label">Email Address</label>
            <input
              type="email"
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              placeholder="e.g. kush@example.com"
              className="modal-input"
            />
          </div>

          <div className="modal-field">
            <label className="modal-label">Gemini API Key</label>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="Paste AI Studio key..."
              className="modal-input"
            />
          </div>
        </div>

        {message && <div className="modal-message">{message}</div>}

        <div className="modal-actions">
          <button onClick={handleClearChat} className="modal-danger">
            Wipe Memory Logs
          </button>
          <div className="modal-actions-right">
            <button onClick={onClose} className="modal-secondary">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="modal-primary">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
