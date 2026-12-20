'use client';

import { ELEMENTS } from '../../data/gameData';
import { elementIcon, skillEmblemSvg, starIcon } from '../../ui/icons';
import SvgIcon from './SvgIcon';

export default function IncantationsTab({ deity, assets }) {
  const el = ELEMENTS[deity.element];
  const skillArt = (cardId) => assets['skill_' + cardId] || assets['card_' + deity.id];
  const ultArt = assets['splash_' + deity.id] || assets['card_' + deity.id];

  return (
    <div className="hsr-workshop-shell">
      <div className="hsr-cards-grid" id="tarotShowcase">
        {deity.cards.map((c, idx) => {
          const typeTag = c.type === 'heal' ? 'HEAL' : c.type === 'buff' ? 'WARD' : c.target === 'all' ? 'AOE' : 'STRIKE';
          const hasSkill = !!assets['skill_' + c.id];
          return (
            <section key={c.id} className="hsr-panel hsr-skill-pillar">
              <div className="hsr-skill-top">
                <div className={`tarot-card el-${deity.element} star2 ${hasSkill ? 'has-skill-art' : `slot-s${idx + 1}`}`}>
                  <span className="card-corner tl" /><span className="card-corner tr" />
                  <span className="card-corner bl" /><span className="card-corner br" />
                  <div className="tarot-art">
                    <img src={skillArt(c.id)} alt={c.name} />
                    <span className="tarot-crest" style={{ color: el.color }}>
                      <SvgIcon html={elementIcon(deity.element, 11)} /> {typeTag}
                    </span>
                    <span className="tarot-rank">I → III</span>
                  </div>
                  <div className="tarot-medallion"><SvgIcon html={skillEmblemSvg(c.type, c.target, false)} /></div>
                  <div className="tarot-body">
                    <div className="tarot-name">{c.name}</div>
                    <div className="tarot-desc">{el.label} • {c.target === 'all' ? 'All Targets' : 'Single Target'}</div>
                  </div>
                </div>
              </div>
              <div className="hsr-rank-list">
                <div className="hsr-rank-row"><span className="hsr-rr-badge"><SvgIcon html={starIcon(9)} /> I</span><p>{c.desc[0]}</p></div>
                <div className="hsr-rank-row"><span className="hsr-rr-badge r2"><SvgIcon html={starIcon(9)} /> II</span><p>{c.desc[1]}</p></div>
                <div className="hsr-rank-row"><span className="hsr-rr-badge r3"><SvgIcon html={starIcon(9)} /> III</span><p>{c.desc[2]}</p></div>
              </div>
            </section>
          );
        })}

        <section className="hsr-panel hsr-skill-pillar ult-pillar">
          <div className="hsr-skill-top">
            <div className={`tarot-card el-${deity.element} ult`}>
              <span className="card-corner tl" /><span className="card-corner tr" />
              <span className="card-corner bl" /><span className="card-corner br" />
              <div className="tarot-art">
                <img src={ultArt} alt={deity.ult.name} />
                <span className="tarot-crest" style={{ color: 'var(--gold-bright)' }}>5 MOXIE</span>
                <span className="tarot-rank">ULT</span>
              </div>
              <div className="tarot-medallion"><SvgIcon html={skillEmblemSvg(deity.ult.type, deity.ult.target, true)} /></div>
              <div className="tarot-body">
                <div className="tarot-name">{deity.ult.name}</div>
                <div className="tarot-desc">Ultimate Incantation</div>
              </div>
            </div>
          </div>
          <div className="hsr-rank-list">
            <div className="hsr-rank-row"><span className="hsr-rr-badge ult">ULT</span><p>{deity.ult.desc}</p></div>
            <div className="hsr-rank-row passive"><span className="hsr-rr-badge">PAS</span><p><strong>{deity.passive.name}:</strong> {deity.passive.desc}</p></div>
          </div>
        </section>
      </div>
    </div>
  );
}
