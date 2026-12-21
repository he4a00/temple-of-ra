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

  return (
    <div className="lab-overlay lab-acq-overlay" onClick={() => setPayload(null)}>
      <div className="lab-acq-card is-global-reward" onClick={(e) => e.stopPropagation()}>
        <div className="lab-acq-kicker">{payload.kicker || 'REWARDS ACQUIRED'}</div>
        <h2 className="display-title lab-acq-title">{payload.title || 'Rewards Claimed'}</h2>
        {payload.subtitle && <p className="lab-acq-desc">{payload.subtitle}</p>}

        {items.length > 0 && (
          <div className="grm-grid">
            {items.map((it, idx) => (
              <div key={idx} className={`grm-tile ${it.rarity ? `r-${it.rarity}` : ''}`}>
                <img src={it.icon || ASSETS.ico_gold} alt={it.label || ''} className="grm-ico" />
                <div className="grm-copy">
                  <strong>{it.amount != null ? it.amount : it.label}</strong>
                  {it.amount != null && <span>{it.label}</span>}
                </div>
              </div>
            ))}
          </div>
        )}

        <button type="button" className="brass-btn gold lab-acq-btn" onClick={() => setPayload(null)}>
          Confirm
        </button>
      </div>
    </div>
  );
}
