'use client';

import { RARITY, ELEMENTS, DEITY_MAP, WEAPON_MAP, SHOP_ITEMS } from '../../data/gameData';
import { state, saveState, grantDeityCopy, grantWeaponCopy } from '../../core/state';
import { useGame } from '../../context/GameContext';
import { sfx } from '../../audio/sound';
import { elementIcon, rarityStarsHtml } from '../../ui/icons';
import SvgIcon from '../resonators/SvgIcon';

const rarityColor = (r) => (r === 'mythic' ? '#e27866' : r === 'legendary' ? '#edd08c' : r === 'epic' ? '#b997df' : '#52baa0');

export default function ExchangeScreen() {
  const { assets, refresh } = useGame();
  const featured = SHOP_ITEMS.find((x) => x.id === 'shop_ra') || SHOP_ITEMS.find((x) => x.kind === 'deity');
  const sideRelics = SHOP_ITEMS.filter((x) => x.id !== featured?.id && (x.kind === 'deity' || x.kind === 'weapon'));
  const supplies = SHOP_ITEMS.filter((x) => x.kind === 'ankh' || x.kind === 'dust' || x.kind === 'gold');
  const ambUrl = featured?.kind === 'deity' ? (assets['splash_' + featured.itemId] || assets['card_' + featured.itemId]) : null;

  const renderOwnedBadge = (it) => {
    if (it.kind === 'deity') {
      const o = state.deities[it.itemId];
      if (!o) return <span className="exch-status is-new">NOT RECRUITED</span>;
      const p = (o.pyramidTier || 0) + (o.dups || 0);
      if (p >= 5) return <span className="exch-status is-max">MAX • P5</span>;
      return <span className="exch-status is-owned">OWNED • P{o.pyramidTier || 0}{o.dups ? ` (+${o.dups})` : ''}</span>;
    }
    if (it.kind === 'weapon') {
      const w = state.weapons[it.itemId];
      if (!w) return <span className="exch-status is-new">UNFORGED</span>;
      if (w.refine >= 5) return <span className="exch-status is-max">MAX • R5</span>;
      return <span className="exch-status is-owned">OWNED • R{w.refine}</span>;
    }
    if (it.kind === 'ankh') return <span className="exch-status is-owned">IN VAULT • {state.ankh.toLocaleString()}</span>;
    if (it.kind === 'dust') return <span className="exch-status is-owned">IN VAULT • {state.dust.toLocaleString()}</span>;
    if (it.kind === 'gold') return <span className="exch-status is-owned">IN VAULT • {state.gold.toLocaleString()}</span>;
    return null;
  };

  const handleBuy = (it) => {
    if (!it || state.scarabDust < it.cost) return;
    state.scarabDust -= it.cost;

    let spotlightItem = null;
    if (it.kind === 'ankh') {
      state.ankh += it.amount;
      sfx.reveal('legendary');
    } else if (it.kind === 'dust') {
      state.dust += it.amount;
      sfx.reveal('epic');
    } else if (it.kind === 'gold') {
      state.gold += it.amount;
      sfx.reveal('epic');
    } else if (it.kind === 'deity') {
      const res = grantDeityCopy(it.itemId);
      const deity = DEITY_MAP[it.itemId];
      if (deity) {
        spotlightItem = {
          kind: 'deity', item: deity, rarity: deity.rarity,
          isNew: res.isNew, up: res.up, overflowDust: res.overflowDust || 0, dust: res.overflowDust || 0,
          fakeout: false, revealed: false,
        };
      }
    } else if (it.kind === 'weapon') {
      const res = grantWeaponCopy(it.itemId);
      const weapon = WEAPON_MAP[it.itemId];
      if (weapon) {
        spotlightItem = {
          kind: 'weapon', item: weapon, rarity: weapon.rarity,
          isNew: res.isNew, up: res.up, overflowDust: res.overflowDust || 0, dust: res.overflowDust || 0,
          fakeout: false, revealed: false,
        };
      }
    }

    saveState();
    window.__raBridge?.updateCurrencies();
    refresh();

    if (spotlightItem) {
      window.__raBridge?.playShopReveal(spotlightItem);
    } else {
      const rewardItems = [];
      if (it.kind === 'ankh') rewardItems.push({ kind: 'ankh', label: 'Royal Ankh Seal', amount: it.amount });
      else if (it.kind === 'dust') rewardItems.push({ kind: 'dust', label: 'Solar Essence', amount: it.amount });
      else if (it.kind === 'gold') rewardItems.push({ kind: 'gold', label: 'Solar Gold', amount: it.amount });
      window.__raShowRewardModal?.({
        kicker: 'TEMPLE EXCHANGE',
        title: it.name,
        subtitle: 'Your Scarab Shards have been exchanged for sacred supplies.',
        items: rewardItems,
      });
    }
  };

  const renderBuyBtn = (it, label = 'Exchange', extraCls = '') => {
    const canBuy = state.scarabDust >= it.cost;
    return (
      <button type="button" className={`brass-btn exch-buy-btn ${canBuy ? 'gold' : ''} ${extraCls}`} disabled={!canBuy} onClick={() => handleBuy(it)}>
        <span>{label}</span>
        <span className="exch-cost"><img src={assets.ico_scarab} className="cur-img sm" alt="" /> {it.cost.toLocaleString()}</span>
      </button>
    );
  };

  const fDeity = featured?.kind === 'deity' ? DEITY_MAP[featured.itemId] : null;
  const fArt = fDeity ? (assets['splash_' + fDeity.id] || assets['card_' + fDeity.id]) : assets.splash_ra;
  const fEl = fDeity ? ELEMENTS[fDeity.element] : null;
  const fRarity = fDeity?.rarity || 'mythic';

  return (
    <>
      <div className="exchange-ambient" id="exchangeAmbient" aria-hidden="true" style={ambUrl ? { backgroundImage: `url(${ambUrl})` } : undefined} />
      <div className="chamber-scroll exchange-scroll">
        <div className="exchange-topbar">
          <div>
            <div className="header-kicker">MERCHANT OF BUBASTIS</div>
            <h2 className="section-hero-title">Temple Exchange</h2>
            <p className="chamber-lead">Every Invocation yields Scarab Shards — exchange them for Royal Ankh Seals, Solar Essence, or guaranteed Netjer and signature relics.</p>
          </div>
          <div className="exchange-balance-pill" title="Scarab Shards — earned strictly from Invocations & duplicates">
            <img src={assets.ico_scarab} alt="" />
            <div>
              <small>SCARAB SHARDS</small>
              <strong>{state.scarabDust.toLocaleString()}</strong>
            </div>
          </div>
        </div>

        <div className="exchange-layout" id="shopGrid">
          <div className="exchange-hero-grid">
            {featured && (
              <article className={`exch-featured r-${fRarity}`}>
                <div className="exch-featured-bg" style={{ backgroundImage: `url(${fArt})` }} />
                <div className="exch-featured-scrim" />
                <div className="exch-featured-shimmer" />
                <span className="card-corner tl" /><span className="card-corner tr" />
                <span className="card-corner bl" /><span className="card-corner br" />
                <div className="exch-featured-top">
                  <span className="exch-kicker">GRAND SOVEREIGN OFFERING</span>
                  {renderOwnedBadge(featured)}
                </div>
                <div className="exch-featured-body">
                  <div className="exch-meta-row">
                    <span className="exch-rarity" style={{ color: rarityColor(fRarity) }}>{RARITY[fRarity].label}</span>
                    {fEl ? <span className="exch-el" style={{ color: fEl.color }}><SvgIcon html={elementIcon(fDeity.element, 14)} /> {fEl.label}</span> : null}
                    {fDeity ? <span className="exch-role">{fDeity.role}</span> : null}
                  </div>
                  <div className="exch-stars" style={{ color: rarityColor(fRarity) }}><SvgIcon html={rarityStarsHtml('legendary', 13)} /></div>
                  <h3 className="exch-featured-name">{featured.name}</h3>
                  {fDeity?.quotes?.[0] ? <p className="exch-quote">&ldquo;{fDeity.quotes[0]}&rdquo;</p> : null}
                  <p className="exch-featured-desc">{featured.desc}</p>
                  <div className="exch-featured-actions">
                    {renderBuyBtn(featured, fDeity ? 'Invoke Sovereign' : 'Exchange', 'is-hero')}
                    <span className="exch-note">Plays full splash reveal on exchange</span>
                  </div>
                </div>
              </article>
            )}

            <div className="exch-side-stack">
              {sideRelics.map((it) => {
                const isDeity = it.kind === 'deity';
                const meta = isDeity ? DEITY_MAP[it.itemId] : WEAPON_MAP[it.itemId];
                const rKey = meta?.rarity || 'legendary';
                const artUrl = isDeity
                  ? (assets['splash_' + it.itemId] || assets['card_' + it.itemId])
                  : (assets['splash_' + it.itemId] || assets[meta?.art || 'wpn_scepter']);
                const el = isDeity && meta ? ELEMENTS[meta.element] : null;
                return (
                  <article key={it.id} className={`exch-banner r-${rKey} ${isDeity ? 'is-deity' : 'is-weapon'}`}>
                    <div className="exch-banner-bg" style={{ backgroundImage: `url(${artUrl})` }} />
                    <div className="exch-banner-scrim" />
                    <span className="card-corner tl" /><span className="card-corner tr" />
                    <span className="card-corner bl" /><span className="card-corner br" />
                    <div className="exch-banner-content">
                      <div className="exch-banner-top">
                        <div className="exch-meta-row">
                          <span className="exch-rarity" style={{ color: rarityColor(rKey) }}>{RARITY[rKey].label}</span>
                          {el ? <span className="exch-el" style={{ color: el.color }}><SvgIcon html={elementIcon(meta.element, 13)} /> {el.label}</span> : <span className="exch-role">SIGNATURE RELIC</span>}
                        </div>
                        {renderOwnedBadge(it)}
                      </div>
                      <div className="exch-banner-mid">
                        <div className="exch-stars sm" style={{ color: rarityColor(rKey) }}><SvgIcon html={rarityStarsHtml('legendary', 11)} /></div>
                        <h4 className="exch-banner-name">{it.name}</h4>
                        <p className="exch-banner-desc">{it.desc}</p>
                      </div>
                      <div className="exch-banner-foot">{renderBuyBtn(it, isDeity ? 'Recruit' : 'Forge Relic')}</div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="exch-section-head">
            <span className="exch-section-kicker">SACRED SUPPLIES &amp; SEALS</span>
            <span className="exch-section-line" />
          </div>

          <div className="exch-supplies-grid">
            {supplies.map((it) => {
              const isAnkh = it.kind === 'ankh';
              const isGold = it.kind === 'gold';
              const artUrl = isAnkh ? assets.ico_ankh : isGold ? assets.ico_gold : assets.shop_dust_coffer;
              const tagTxt = isAnkh ? (it.amount >= 10 ? 'INVOCATION BUNDLE' : 'INVOCATION SEAL') : isGold ? 'TREASURY COFFER' : 'EXP MATERIAL';
              return (
                <article key={it.id} className={`exch-supply-card ${isAnkh ? 'is-ankh' : 'is-dust'}`}>
                  <div className={`exch-supply-art ${isAnkh || isGold ? 'is-icon' : ''}`}><img src={artUrl} alt="" /></div>
                  <div className="exch-supply-info">
                    <div className="exch-supply-head">
                      <span className="exch-supply-tag">{tagTxt}</span>
                      {renderOwnedBadge(it)}
                    </div>
                    <h4 className="exch-supply-name">{it.name}</h4>
                    <p className="exch-supply-desc">{it.desc}</p>
                  </div>
                  <div className="exch-supply-cta">{renderBuyBtn(it, 'Exchange')}</div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
