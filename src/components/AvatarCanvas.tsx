import React from 'react';

interface AvatarCanvasProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  isLoaded: boolean;
  loadingProgress: number;
  loadingStatus: string;
}

export const AvatarCanvas: React.FC<AvatarCanvasProps> = ({
  containerRef,
  isLoaded,
  loadingProgress,
  loadingStatus,
}) => {
  return (
    <div className="avatar-canvas">
      {/* Three.js Canvas Container */}
      <div 
        ref={containerRef} 
        className="avatar-canvas-inner" 
        style={{ background: 'transparent' }}
      />

      {/* Loading Overlay */}
      {!isLoaded && (
        <div className="avatar-loading">
          <div className="avatar-loading-title">ARIA</div>
          <div className="avatar-loading-bar">
            <div
              className="avatar-loading-bar-fill"
              style={{ width: `${loadingProgress}%` }}
            />
          </div>
          <div className="avatar-loading-status">{loadingStatus}</div>
          <div className="avatar-loading-progress">{Math.round(loadingProgress)}%</div>
        </div>
      )}
    </div>
  );
};
