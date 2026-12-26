import React from 'react';
import { Check, ExternalLink } from 'lucide-react';
import { KIT_TIERS, TICKETS_URL } from '../../data/raceData';
import { TacticalButton } from '../ui/TacticalButton';
import { HairlineCard } from '../ui/HairlineCard';

export interface Ch07KitTicketsProps {
  onClaimEntry?: () => void;
}

const CH07_STYLES = `
.bp-ch07 {
  position: relative;
  min-height: 100svh;
  background: #050505;
  border-top: 1px solid #2A2625;
}
.bp-ch07-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 32px;
}
.bp-ch07-media {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 16px;
  margin-bottom: 32px;
}
.bp-ch07-photo {
  position: relative;
  aspect-ratio: 16 / 10;
  border: 1px solid #3A3533;
  background: #0b0b0b;
  overflow: hidden;
}
.bp-ch07-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.bp-ch07-photo-tag {
  position: absolute;
  left: 12px;
  bottom: 12px;
  background: rgba(5, 5, 5, 0.88);
  border: 1px solid #3A3533;
  padding: 5px 10px;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.14em;
  color: #E8E4E2;
}
.bp-ch07-tiers {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  align-items: stretch;
}
.bp-ch07-tier-inner {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  gap: 24px;
}
.bp-ch07-price {
  font-family: var(--font-display);
  font-size: clamp(1.7rem, 2.6vw, 2.4rem);
  color: #E8E4E2;
  margin-top: 12px;
  font-variant-numeric: tabular-nums;
}
.bp-ch07-perks {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
  border-top: 1px solid #2A2625;
  padding-top: 16px;
}
.bp-ch07-perk {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 14px;
  color: #9A9590;
  line-height: 1.45;
}
@media (max-width: 1023px) {
  .bp-ch07-tiers {
    grid-template-columns: 1fr;
  }
  .bp-ch07-media {
    grid-template-columns: 1fr;
  }
}
`;

export const Ch07KitTickets: React.FC<Ch07KitTicketsProps> = ({ onClaimEntry }) => {
  return (
    <section id="kit" className="chapter bp-ch07" aria-label="Race Kit and Ticket Tiers">
      <style>{CH07_STYLES}</style>
      <div className="chapter-inner">
        <div className="bp-ch07-head">
          <div>
            <div className="mono" style={{ fontSize: 11, color: '#E4573D' }}>
              07 / KIT + TICKETS
            </div>
            <h2 className="display" style={{ fontSize: 'clamp(1.8rem, 4.2vw, 3.6rem)', color: '#E8E4E2', marginTop: 8 }}>
              RACE <span style={{ color: '#E4573D' }}>PASSES</span>
            </h2>
          </div>

          <TacticalButton
            variant="primary"
            size="md"
            href={TICKETS_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>REGISTER ON DISTRICT</span>
            <ExternalLink size={14} strokeWidth={1.5} />
          </TacticalButton>
        </div>

        {/* Editorial Kit Showcase */}
        <div className="bp-ch07-media">
          <div className="bp-ch07-photo">
            <img src="/assets/images/kit-01.webp" alt="BHAG PRIX race kit apparel" loading="lazy" />
            <span className="bp-ch07-photo-tag">KIT 01 / RACE TEE + BIB</span>
          </div>
          <div className="bp-ch07-photo">
            <img src="/assets/images/kit-02.webp" alt="BHAG PRIX paddock club pack" loading="lazy" />
            <span className="bp-ch07-photo-tag">KIT 02 / PADDOCK EDITION</span>
          </div>
        </div>

        {/* 3 Ticket / Kit Tiers */}
        <div className="bp-ch07-tiers">
          {KIT_TIERS.map((tier) => (
            <HairlineCard key={tier.id} active={tier.recommended}>
              <div className="bp-ch07-tier-inner">
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="mono" style={{ fontSize: 10, color: '#9A9590' }}>
                      {tier.code}
                    </span>
                    <span
                      className="mono"
                      style={{
                        fontSize: 9,
                        padding: '3px 7px',
                        background: tier.recommended ? '#E4573D' : '#050505',
                        color: tier.recommended ? '#050505' : '#E4573D',
                        border: tier.recommended ? '1px solid #E4573D' : '1px solid #3A3533',
                        fontWeight: tier.recommended ? 600 : 400,
                      }}
                    >
                      {tier.tag}
                    </span>
                  </div>

                  <h3 className="display" style={{ fontSize: 22, color: '#E8E4E2', marginTop: 14 }}>
                    {tier.name}
                  </h3>
                  <div className="bp-ch07-price">{tier.price}</div>

                  <ul className="bp-ch07-perks" style={{ marginTop: 20 }}>
                    {tier.perks.map((perk) => (
                      <li key={perk} className="bp-ch07-perk">
                        <Check size={14} strokeWidth={1.5} color="#E4573D" style={{ flexShrink: 0, marginTop: 3 }} />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {tier.recommended && onClaimEntry ? (
                  <TacticalButton
                    variant="filled"
                    size="lg"
                    fullWidth
                    onClick={onClaimEntry}
                  >
                    <span>{tier.cta}</span>
                  </TacticalButton>
                ) : (
                  <TacticalButton
                    variant={tier.recommended ? 'filled' : 'primary'}
                    size="lg"
                    fullWidth
                    href={TICKETS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>{tier.cta}</span>
                    <ExternalLink size={14} strokeWidth={1.5} />
                  </TacticalButton>
                )}
              </div>
            </HairlineCard>
          ))}
        </div>
      </div>
    </section>
  );
};
