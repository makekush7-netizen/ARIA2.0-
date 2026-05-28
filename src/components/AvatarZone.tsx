import React from 'react';

export const AvatarZone = ({
  greeting,
  userName,
  memoryData,
  activeTask,
  taskLog,
  vrm,
  onToggleBubble,
}: {
  greeting: string;
  userName: string;
  memoryData: Record<string, string>;
  activeTask: string | null;
  taskLog: string[];
  vrm: any;
  onToggleBubble: () => void;
}) => {
  const firstName = userName ? userName.split(' ')[0] : 'there';
  const memCount = Object.keys(memoryData || {}).filter(k => memoryData[k]).length;

  return (
    <div className="avatar-zone">
      <div className="avatar-greeting">
        <h2>
          {greeting},<br />
          {firstName}
        </h2>
        <p>How can I help you today?</p>
      </div>

      <div className="avatar-canvas-wrap" style={{ position: 'relative' }}>
        <button className="bubble-toggle" onClick={onToggleBubble} title="Bubble mode">
          ⊙
        </button>

        {activeTask && (
          <div
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              background: 'rgba(21, 19, 17, 0.85)',
              backdropFilter: 'blur(20px)',
              border: '1px solid var(--border)',
              borderRadius: '16px',
              padding: '16px',
              width: '280px',
              pointerEvents: 'auto',
              zIndex: 10,
              boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
            }}
          >
            <h4
              style={{
                color: 'var(--gold)',
                margin: '0 0 12px 0',
                fontSize: '13px',
                letterSpacing: '0.5px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              ACTIVE TASK
            </h4>

            <div style={{ fontSize: '12px', color: 'var(--text)', lineHeight: '1.4' }}>
              {activeTask}
            </div>
          </div>
        )}

        <div ref={vrm.containerRef} style={{ width: '100%', height: '100%' }} />

        {!vrm.isLoaded && (
          <div className="avatar-loading-overlay">
            <div className="avatar-loading-bar">
              <div
                className="avatar-loading-bar-fill"
                style={{ width: `${vrm.loadingProgress}%` }}
              />
            </div>
            <div className="avatar-loading-text">{vrm.loadingStatus}</div>
          </div>
        )}
      </div>

      <div className="status-cards">
        <div className="status-card">
          <div className="status-card-icon">✓</div>
          <div className="status-card-info">
            <div className="status-card-label">Focus Mode</div>
            <div className="status-card-value">On</div>
          </div>
        </div>
        <div className="status-card">
          <div className="status-card-icon">▶</div>
          <div className="status-card-info">
            <div className="status-card-label">Active Task</div>
            <div className="status-card-value">{activeTask || 'Idle'}</div>
          </div>
        </div>
        <div className="status-card">
          <div className="status-card-icon">◈</div>
          <div className="status-card-info">
            <div className="status-card-label">Memory</div>
            <div className="status-card-value">{memCount} stored</div>
          </div>
        </div>
      </div>
    </div>
  );
};
