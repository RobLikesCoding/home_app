import React, { useState } from 'react';
import { UserSettings } from '../types';

interface Props {
  onSave: (settings: UserSettings) => void;
  onClose: () => void;
  initialSettings: UserSettings | null;
}

const SettingsModal: React.FC<Props> = ({ onSave, onClose, initialSettings }) => {
  const [home,      setHome]      = useState(initialSettings?.homePostcode  || '');
  const [workMe,    setWorkMe]    = useState(initialSettings?.workPostcodeMe || '');
  const [dest2Name, setDest2Name] = useState(initialSettings?.dest2Name     || '');
  const [dest2Post, setDest2Post] = useState(initialSettings?.dest2Postcode || '');

  const handleSave = () => {
    if (!home || !workMe || !dest2Post) {
      alert('All postcodes are required.');
      return;
    }
    onSave({
      homePostcode:    home.toUpperCase().replace(/\s/g, ''),
      workPostcodeMe:  workMe.toUpperCase().replace(/\s/g, ''),
      dest2Name:       dest2Name || 'Office',
      dest2Postcode:   dest2Post.toUpperCase().replace(/\s/g, ''),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(16px)' }}
    >
      <div className="dashboard-card p-8 w-full" style={{ maxWidth: '460px' }}>
        <h2
          className="card-label"
          style={{ fontSize: '0.75rem', letterSpacing: '0.22em', marginBottom: '28px', textAlign: 'center' }}
        >
          Dashboard Configuration
        </h2>

        <div className="flex flex-col gap-5">
          <label className="flex flex-col gap-2">
            <span className="card-label text-secondary">Home Postcode</span>
            <input
              className="modal-input"
              value={home}
              onChange={e => setHome(e.target.value)}
              placeholder="E17 4PP"
              autoCapitalize="characters"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="card-label text-secondary">My Office — Skyports</span>
            <input
              className="modal-input"
              value={workMe}
              onChange={e => setWorkMe(e.target.value)}
              placeholder="E14 5JJ"
              autoCapitalize="characters"
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="flex flex-col gap-2">
              <span className="card-label text-secondary">Partner Destination</span>
              <input
                className="modal-input"
                value={dest2Name}
                onChange={e => setDest2Name(e.target.value)}
                placeholder="Google HQ"
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="card-label text-secondary">Partner Postcode</span>
              <input
                className="modal-input"
                value={dest2Post}
                onChange={e => setDest2Post(e.target.value)}
                placeholder="N1C 4AG"
                autoCapitalize="characters"
              />
            </label>
          </div>
        </div>

        <div className="flex gap-3 mt-8">
          <button
            onClick={handleSave}
            style={{
              flex: 1,
              background: 'var(--text)',
              color: 'var(--bg)',
              padding: '14px',
              borderRadius: '12px',
              fontFamily: 'Space Grotesk, sans-serif',
              fontWeight: 700,
              fontSize: '0.75rem',
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Apply
          </button>
          {initialSettings && (
            <button
              onClick={onClose}
              className="card-label text-secondary"
              style={{
                padding: '14px 20px',
                borderRadius: '12px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
