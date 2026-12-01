import React from 'react';

const Logo = ({ size = "normal" }) => {
  const styles = {
    normal: {
      imgSize: '38px',
      borderRadius: '10px',
      gap: '10px',
      fontSize: '16px',
      showWordmarkBeside: true,
    },
    medium: {
      imgSize: '72px',
      borderRadius: '16px',
      gap: '10px',
      fontSize: '18px',
      showWordmarkBeside: false,
    },
    large: {
      imgSize: '96px',
      borderRadius: '20px',
      gap: '12px',
      fontSize: '20px',
      showWordmarkBeside: false,
    }
  };

  const current = styles[size] || styles.normal;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: current.gap, userSelect: 'none' }}>
      <div
        style={{
          width: current.imgSize,
          height: current.imgSize,
          aspectRatio: '1 / 1',
          borderRadius: current.borderRadius,
          overflow: 'hidden',
          backgroundColor: '#121212',
          border: '1px solid var(--border-color, rgba(147, 102, 255, 0.28))',
          boxShadow: current.showWordmarkBeside
            ? '0 2px 8px rgba(0, 0, 0, 0.14)'
            : '0 8px 24px rgba(124, 58, 237, 0.2)',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <img
          src="/prepmarks-logo.png"
          alt="PrepMarks"
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
          }}
        />
      </div>

      {current.showWordmarkBeside && (
        <div
          className="logo-text sidebar-brand-name"
          style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', lineHeight: '1.1' }}
        >
          <span style={{
            color: 'var(--text-primary)',
            fontWeight: 800,
            fontSize: current.fontSize,
            letterSpacing: '0.3px',
            fontFamily: 'system-ui, sans-serif'
          }}>
            Prep
          </span>
          <span style={{
            color: '#9366ff',
            fontWeight: 800,
            fontSize: current.fontSize,
            fontFamily: 'system-ui, sans-serif'
          }}>
            Marks
          </span>
        </div>
      )}
    </div>
  );
};

export default Logo;
