import React, { useState, useEffect, useRef } from 'react';

const TIMEOUT = 30;

export const HITLModal = ({
  request,
  onRespond,
}: {
  request: any;
  onRespond: (response: any) => void;
}) => {
  const [countdown, setCountdown] = useState(TIMEOUT);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    setCountdown(TIMEOUT);

    timerRef.current = setInterval(() => {
      setCountdown((p) => {
        if (p <= 1) {
          clearInterval(timerRef.current);
          onRespond(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [request]);

  return (
    <div className="hitl-overlay">
      <div className="hitl-header">
        <div className="hitl-title">⚡ {request?.title || 'Permission Request'}</div>
        <div className="hitl-countdown">Timeout in {countdown}s</div>
      </div>
      <div className="hitl-desc">{request?.description || 'ARIA requires your permission.'}</div>

      <div className="hitl-actions">
        <button
          className="hitl-allow"
          onClick={() => {
            clearInterval(timerRef.current);
            onRespond(true);
          }}
        >
          Allow
        </button>
        <button
          className="hitl-deny"
          onClick={() => {
            clearInterval(timerRef.current);
            onRespond(false);
          }}
        >
          Deny
        </button>
      </div>
    </div>
  );
};
