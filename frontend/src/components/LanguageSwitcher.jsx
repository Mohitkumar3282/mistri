import React, { useState, useRef, useEffect } from 'react';
import { Globe, Check } from 'lucide-react';
import { useStore } from '../context/StoreContext';

// Compact language dropdown: "EN"/"हिं" pill that opens a 2-item menu.
// Reused on both the desktop Header and the mobile MobileHeader.
export const LanguageSwitcher = ({ compact }) => {
  const { language, setLanguage } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const options = [
    { code: 'en', label: 'English', short: 'EN' },
    { code: 'hi', label: 'हिन्दी', short: 'हिं' },
  ];
  const current = options.find((o) => o.code === language) || options[0];

  return (
    <div ref={wrapperRef} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        title="Change language"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          background: compact ? '#1E293B' : '#F1F5F9',
          color: compact ? '#FFFFFF' : 'var(--primary-navy)',
          border: compact ? 'none' : '1px solid var(--border-subtle)',
          borderRadius: compact ? '50%' : '8px',
          padding: compact ? 0 : '6px 10px',
          width: compact ? '32px' : 'auto',
          height: compact ? '32px' : 'auto',
          justifyContent: 'center',
          cursor: 'pointer',
          fontSize: '0.78rem',
          fontWeight: '700',
          flexShrink: 0,
        }}
      >
        <Globe size={compact ? 15 : 14} />
        {!compact && <span>{current.short}</span>}
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            background: '#FFFFFF',
            border: '1px solid var(--border-subtle)',
            borderRadius: '10px',
            boxShadow: '0 8px 24px rgba(8,39,76,0.15)',
            minWidth: '140px',
            zIndex: 2000,
            overflow: 'hidden',
          }}
        >
          {options.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => { setLanguage(opt.code); setIsOpen(false); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                padding: '10px 12px',
                background: opt.code === language ? '#F1F5F9' : 'transparent',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: opt.code === language ? '700' : '500',
                color: 'var(--text-primary)',
                textAlign: 'left',
              }}
            >
              <span>{opt.label}</span>
              {opt.code === language && <Check size={14} color="var(--primary-orange)" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
