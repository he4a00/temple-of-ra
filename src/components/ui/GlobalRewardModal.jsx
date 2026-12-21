'use client';

import { useEffect, useState } from 'react';
import { ASSETS } from '../../data/assets';

export default function GlobalRewardModal() {
  const [payload, setPayload] = useState(null);

  useEffect(() => {
    const handler = (data) => setPayload(data || null);
    window.__raShowRewardModal = handler;
    return () => {
      if (window.__raShowRewardModal === handler) delete window.__raShowRewardModal;
    };
  }, []);

  if (!payload) return null;

  const items = Array.isArray(payload.items) ? payload.items : [];

  const resolveIcon = (it) => {
    if (it.icon) return it.icon;
    if (it.kind === 'dust') return ASSETS.ico_dust;
    if (it.kind === 'ankh') return ASSETS.ico_ankh;
    if (it.kind === 'scarab') return ASSETS.ico_scarab;
    if (it.kind === 'amber') return ASSETS.ico_amber || null;
    return ASSETS.ico_gold;
  };

  return (
    <div className="lab-overlay lab-acq-overlay" style={{ zIndex: 9999 }} onClick={() => setPayload(null)}>
      <div className="lab-acq-card is-global-reward" onClick={(e) => e.stopPropagation()}>
        <div className="lab-acq-kicker">{payload.kicker || 'REWARDS ACQUIRED'}</div>
        <h2 className="display-title lab-acq-title">{payload.title || 'Rewards Claimed'}</h2>
        {payload.subtitle && <p className="lab-acq-desc">{payload.subtitle}</p>}

        {items.length > 0 && (
          <div className="grm-grid">
            {items.map((it, idx) => {
              const iconSrc = resolveIcon(it);
              const amtText = typeof it.amount === 'number'
                ? `+${it.amount.toLocaleString()}`
                : (it.amount != null ? it.amount : it.label);
              return (
                <div key={idx} className={`grm-tile ${it.rarity ? `r-${it.rarity}` : ''}`}>
                  {iconSrc ? (
                    <img src={iconSrc} alt={it.label || ''} className="grm-ico" />
                  ) : (
                    <span className="grm-gem" aria-hidden="true">◆</span>
                  )}
                  <div className="grm-copy">
                    <strong>{amtText}</strong>
                    {it.amount != null && <span>{it.label}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button type="button" className="brass-btn gold lab-acq-btn" onClick={() => setPayload(null)}>
          Confirm
        </button>
      </div>
    </div>
  );
}
