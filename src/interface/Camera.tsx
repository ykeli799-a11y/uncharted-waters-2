import React from 'react';

/*
  This component should never be rerendered — it’s updated by the game loop.
  The reason this component exists in React is so that the interface can
  co-exist without having to use absolute positioning.
 */

function Camera() {
  return (
    <>
      <canvas id="camera" width="1280" height="800" />
      <canvas
        id="voyage-camera"
        width="1280"
        height="800"
        style={{
          position: 'fixed',
          right: 12,
          bottom: 12,
          width: 320,
          height: 200,
          zIndex: 60,
          pointerEvents: 'none',
          display: 'none',
          border: '3px solid #d8b66c',
          background: '#173b50',
          boxShadow: '0 2px 12px rgba(0,0,0,.65)',
        }}
      />
    </>
  );
}

export default React.memo(Camera, () => true);
