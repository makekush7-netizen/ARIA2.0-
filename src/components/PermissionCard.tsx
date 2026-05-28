import React, { useEffect, useState } from 'react';

interface PermissionCardProps {
  visible: boolean;
  title: string;
  description: string;
  onAllow: () => void;
  onDeny: () => void;
}

export const PermissionCard: React.FC<PermissionCardProps> = ({
  visible,
  title,
  description,
  onAllow,
  onDeny,
}) => {
  const [timeLeft, setTimeLeft] = useState(30.0);

  useEffect(() => {
    if (!visible) return;
    setTimeLeft(30.0);

    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000;
      const remaining = Math.max(30.0 - elapsed, 0);
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        onDeny(); // Auto-deny on timeout
      }
    }, 50);

    return () => clearInterval(interval);
  }, [visible, onDeny]);

  if (!visible) return null;

  const percentage = (timeLeft / 30.0) * 100;

  return (
    <div className="hitl-backdrop">
      <div className="hitl-card">
        <h3 className="hitl-title">{title}</h3>
        <p className="hitl-desc">{description}</p>

        <div className="hitl-timer">
          <div className="hitl-timer-fill" style={{ width: `${percentage}%` }} />
        </div>

        <div className="hitl-actions">
          <button className="hitl-deny" onClick={onDeny}>
            Deny ({Math.ceil(timeLeft)}s)
          </button>
          <button className="hitl-allow" onClick={onAllow}>
            Allow
          </button>
        </div>
      </div>
    </div>
  );
};
