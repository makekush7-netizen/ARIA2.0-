import React, { useState } from 'react';

export const NotepadPanel = () => {
  const [editorContent, setEditorContent] = useState('');
  const [editorTitle, setEditorTitle] = useState('Scratchpad');
  const [notification, setNotification] = useState('');

  const handleCopy = () => {
    navigator.clipboard.writeText(editorContent);
    showNotification('Copied to clipboard!');
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3000);
  };

  return (
    <div className="notepad-container" style={{ display: 'flex', height: '100%', padding: '24px 40px', gap: '24px' }}>
      <div className="notepad-editor" style={{
        flex: 1,
        background: 'var(--surface)',
        backdropFilter: 'blur(24px)',
        border: '1px solid var(--border)',
        borderRadius: '20px',
        display: 'flex',
        flexDirection: 'column',
        padding: '24px',
        position: 'relative'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', gap: '16px' }}>
          <input 
            type="text"
            value={editorTitle}
            onChange={(e) => setEditorTitle(e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: '1px solid transparent',
              fontSize: '20px',
              fontWeight: 600,
              color: 'var(--text)',
              width: '60%',
              outline: 'none',
              paddingBottom: '4px',
              transition: 'border-color 0.2s',
            }}
            onFocus={(e) => e.target.style.borderColor = 'var(--gold)'}
            onBlur={(e) => e.target.style.borderColor = 'transparent'}
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              onClick={handleCopy}
              style={{
                background: 'var(--surface-hover)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '8px 14px',
                color: 'var(--text)',
                cursor: 'pointer',
                fontSize: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--gold)'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              📄 Copy
            </button>
            <button 
              style={{
                background: 'var(--gold)',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 16px',
                color: '#12100e',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600,
                transition: 'all 0.2s',
                boxShadow: '0 0 10px var(--gold-glow)'
              }}
              onClick={() => showNotification('Saved!')}
            >
              💾 Save
            </button>
          </div>
        </div>

        <textarea
          value={editorContent}
          onChange={(e) => setEditorContent(e.target.value)}
          style={{
            flex: 1,
            background: 'rgba(0,0,0,0.15)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            padding: '20px',
            color: 'var(--text)',
            fontFamily: 'monospace',
            fontSize: '14px',
            lineHeight: 1.6,
            resize: 'none',
            outline: 'none',
            transition: 'border-color 0.2s',
            scrollbarWidth: 'thin'
          }}
          onFocus={(e) => e.currentTarget.style.borderColor = 'var(--gold)'}
          onBlur={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
          placeholder="Type notes or research here..."
        />

        {notification && (
          <div style={{
            position: 'absolute',
            bottom: '24px',
            right: '24px',
            background: 'var(--gold)',
            color: '#12100e',
            padding: '10px 20px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 600,
            boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
            animation: 'fade-in 0.2s ease'
          }}>
            {notification}
          </div>
        )}
      </div>
    </div>
  );
};
