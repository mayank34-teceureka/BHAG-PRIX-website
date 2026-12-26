import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PARTNER_CLUBS, PARTNER_SPONSORS } from '../../data/raceData';

const CH08_STYLES = `
.bp-ch08 {
  position: relative;
  min-height: 75svh;
  background: #050505;
  border-top: 1px solid #2A2625;
}
.bp-ch08-section-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #2A2625;
  padding-bottom: 10px;
  margin-bottom: 16px;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.14em;
  color: #9A9590;
}
.bp-ch08-wall {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1px;
  background: #2A2625;
  border: 1px solid #2A2625;
}
.bp-ch08-cell {
  background: #050505;
  min-height: 112px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  gap: 8px;
  transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}
.bp-ch08-cell:hover {
  background: #0e0a09;
}
.bp-ch08-name {
  font-family: var(--font-display);
  font-size: clamp(0.75rem, 1.15vw, 0.95rem);
  letter-spacing: 0.08em;
  color: #E8E4E2;
  text-transform: uppercase;
}
.bp-ch08-cell--sponsor .bp-ch08-name {
  color: #9A9590;
}
.bp-ch08-cell--sponsor:hover .bp-ch08-name {
  color: #E8E4E2;
}
.bp-ch08-enquiry {
  margin-top: 32px;
  border-top: 1px solid #2A2625;
  padding-top: 20px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.bp-ch08-mail {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid #3A3533;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.14em;
  color: #E8E4E2;
  text-transform: uppercase;
}
.bp-ch08-mail:hover {
  border-color: #E4573D;
  color: #E4573D;
}
@media (max-width: 767px) {
  .bp-ch08-wall {
    grid-template-columns: repeat(2, 1fr);
  }
  .bp-ch08-cell {
    min-height: 92px;
    padding: 16px 12px;
  }
}
`;

export const Ch08Partners: React.FC = () => {
  return (
    <section id="partners" className="chapter bp-ch08" aria-label="Partners and Run Clubs">
      <style>{CH08_STYLES}</style>
      <div className="chapter-inner" style={{ display: 'flex', flexDirection: 'column', gap: 36 }}>
        <div>
          <div className="mono" style={{ fontSize: 11, color: '#E4573D' }}>
            08 / PARTNERS
          </div>
          <h2 className="display" style={{ fontSize: 'clamp(1.8rem, 4.2vw, 3.6rem)', color: '#E8E4E2', marginTop: 8 }}>
            CREWS <span style={{ color: '#E4573D' }}>FIRST</span>
          </h2>
        </div>

        {/* Run Clubs First */}
        <div>
          <div className="bp-ch08-section-label">
            <span style={{ color: '#E8E4E2' }}>01 / FOUNDING RUN CLUBS</span>
            <span>COMMUNITY GRID</span>
          </div>
          <div className="bp-ch08-wall">
            {PARTNER_CLUBS.map((club, i) => (
              <div key={club} className="bp-ch08-cell">
                <span className="mono" style={{ fontSize: 9, color: '#E4573D' }}>
                  C-0{i + 1}
                </span>
                <span className="bp-ch08-name">{club}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sponsors Second */}
        <div>
          <div className="bp-ch08-section-label">
            <span>02 / OFFICIAL PARTNERS &amp; SPONSORS</span>
            <span>2027 EDITION</span>
          </div>
          <div className="bp-ch08-wall">
            {PARTNER_SPONSORS.map((sponsor, i) => (
              <div key={sponsor} className="bp-ch08-cell bp-ch08-cell--sponsor">
                <span className="mono" style={{ fontSize: 9, color: '#524d4a' }}>
                  P-0{i + 1}
                </span>
                <span className="bp-ch08-name">{sponsor}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bp-ch08-enquiry">
          <span className="mono" style={{ fontSize: 11, color: '#9A9590' }}>
            BRING YOUR BRAND OR RUN CREW TO JLN STADIUM
          </span>
          <a href="mailto:partners@bhagprix.in" className="bp-ch08-mail">
            <span>PARTNERS@BHAGPRIX.IN</span>
            <ArrowUpRight size={14} strokeWidth={1.5} />
          </a>
        </div>
      </div>
    </section>
  );
};
