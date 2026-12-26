import React, { useEffect, useState } from 'react';
import { Play, Volume2, VolumeX, X } from 'lucide-react';
import { OFFTRACK_ITEMS } from '../../data/raceData';

const GALLERY_PHOTOS = [
  { src: '/assets/images/finish-line.png', label: '04:51.3 FINISH · JLN NIGHT', tag: 'FINISH LINE' },
  { src: '/assets/images/lights-out.png', label: '1 MILE · LIGHTS OUT. GO.', tag: 'FIVE LIGHTS' },
  { src: '/assets/images/afterparty-01.png', label: 'LIVE AFTER PARTY · 22:00', tag: 'AFTERPARTY' },
  { src: '/assets/images/ontrack-5k.png', label: '5K QUALIFIER · FIVE LAPS', tag: 'QUALIFIER' },
  { src: '/assets/images/reel-stadium.jpg', label: 'JLN AERIAL · RED FLOODLIGHTS', tag: 'STADIUM' },
  { src: '/assets/images/reel-flag.jpg', label: 'CHECKERED · FINAL LAP', tag: 'RACE FLAG' },
  { src: '/assets/images/runner-01.png', label: 'DAWN SESSION · NEHRU PARK', tag: 'SILHOUETTE' },
  { src: '/assets/images/runner-02.jpg', label: 'LASER FINISH · SPRINT', tag: 'FINAL MILE' },
  { src: '/assets/images/offtrack-01.png', label: 'HYROX PRO · BHAG CLUB', tag: 'ATHLETES' },
  { src: '/assets/images/jln-key-visual.png', label: 'BHAG PRIX · SPRING 2027', tag: 'KEY VISUAL' },
];

const CH06_STYLES = `
.bp-ch06 {
  position: relative;
  min-height: 100svh;
  background: #050505;
  border-top: 1px solid #2A2625;
  overflow-x: clip;
}
.bp-ch06-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 28px;
}
.bp-ch06-strip {
  display: flex;
  gap: 16px;
  overflow-x: auto;
  padding-bottom: 16px;
  scroll-snap-type: x mandatory;
  scrollbar-color: #7A2216 #050505;
}
.bp-ch06-reel-card {
  flex: 0 0 380px;
  border: 1px solid #3A3533;
  background: #0b0b0b;
  display: flex;
  flex-direction: column;
  scroll-snap-align: start;
  position: relative;
}
.bp-ch06-reel-card--wide {
  flex: 0 0 460px;
  border-color: #E4573D;
}
.bp-ch06-media-box {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  background: #050505;
  overflow: hidden;
  border-bottom: 1px solid #2A2625;
}
.bp-ch06-media-box img,
.bp-ch06-media-box video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.bp-ch06-overlay-btn {
  position: absolute;
  right: 12px;
  bottom: 12px;
  min-height: 44px;
  padding: 0 12px;
  background: rgba(5, 5, 5, 0.86);
  border: 1px solid #E4573D;
  color: #E8E4E2;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
}
.bp-ch06-overlay-btn:hover {
  background: #E4573D;
  color: #050505;
}
.bp-ch06-caption {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.bp-ch06-modal {
  position: fixed;
  inset: 0;
  z-index: 90;
  background: rgba(5, 5, 5, 0.94);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.bp-ch06-modal-inner {
  width: 100%;
  max-width: 980px;
  border: 1px solid #E4573D;
  background: #050505;
  display: flex;
  flex-direction: column;
}
.bp-ch06-modal-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #2A2625;
}
.bp-ch06-close {
  width: 44px;
  height: 44px;
  border: 1px solid #3A3533;
  background: #0b0b0b;
  color: #E8E4E2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.bp-ch06-close:hover {
  border-color: #E4573D;
  color: #E4573D;
}
.bp-ch06-photo-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
  margin-top: 40px;
}
.bp-ch06-photo-tile {
  position: relative;
  border: 1px solid #2A2625;
  background: #0b0b0b;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.bp-ch06-photo-tile:hover {
  border-color: #E4573D;
}
.bp-ch06-photo-tile img {
  width: 100%;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  display: block;
}
.bp-ch06-photo-cap {
  padding: 8px 10px;
  border-top: 1px solid #2A2625;
  background: #050505;
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.12em;
  color: #9A9590;
  text-transform: uppercase;
}
@media (max-width: 1100px) {
  .bp-ch06-photo-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 767px) {
  .bp-ch06-photo-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .bp-ch06-strip {
    flex-direction: column;
    overflow-x: visible;
    scroll-snap-type: none;
  }
  .bp-ch06-reel-card,
  .bp-ch06-reel-card--wide {
    flex: none;
    width: 100%;
  }
}
`;

export const Ch06OffTrack: React.FC = () => {
  const [loopMuted, setLoopMuted] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  return (
    <section id="offtrack" className="chapter bp-ch06" aria-label="Off Track — Culture and Film">
      <style>{CH06_STYLES}</style>
      <div className="chapter-inner">
        <div className="bp-ch06-head">
          <div>
            <div className="mono" style={{ fontSize: 11, color: '#E4573D' }}>
              06 / OFF TRACK
            </div>
            <h2 className="display" style={{ fontSize: 'clamp(1.8rem, 4.2vw, 3.6rem)', color: '#E8E4E2', marginTop: 8 }}>
              CULTURE <span style={{ color: '#E4573D' }}>AFTER DARK</span>
            </h2>
          </div>
          <span className="mono" style={{ fontSize: 11, color: '#9A9590' }}>
            SCROLL FILM STRIP →
          </span>
        </div>

        <div id="offtrack-pin-wrap" style={{ overflow: 'hidden', width: '100%' }}>
        <div className="bp-ch06-strip" style={{ overflowX: 'visible' }}>
          {/* Card 1: Looping reel with tap for sound */}
          <article className="bp-ch06-reel-card bp-ch06-reel-card--wide">
            <div className="bp-ch06-media-box">
              <video
                src="/assets/videos/bhag-loop-02.mp4"
                poster="/assets/images/reel-stadium.jpg"
                autoPlay
                loop
                muted={loopMuted}
                playsInline
                preload="metadata"
              />
              <button
                type="button"
                className="bp-ch06-overlay-btn"
                onClick={() => setLoopMuted((m) => !m)}
                aria-pressed={!loopMuted}
              >
                {loopMuted ? <VolumeX size={13} strokeWidth={1.5} /> : <Volume2 size={13} strokeWidth={1.5} />}
                <span>{loopMuted ? 'TAP FOR SOUND' : 'SOUND ON'}</span>
              </button>
            </div>
            <div className="bp-ch06-caption">
              <span className="mono" style={{ fontSize: 10, color: '#E4573D' }}>
                LOOP 01 / LIVE ATMOSPHERE
              </span>
              <h3 className="display" style={{ fontSize: 18, color: '#E8E4E2' }}>
                THE NIGHT LOOP
              </h3>
              <span className="mono" style={{ fontSize: 10, color: '#9A9590' }}>
                SOUNDTRACK · TRACKSIDE ENERGY
              </span>
            </div>
          </article>

          {/* Card 2: Click-to-open Hero Film Modal */}
          <article className="bp-ch06-reel-card bp-ch06-reel-card--wide">
            <div className="bp-ch06-media-box">
              <img
                src="/assets/images/afterparty-dj.jpg"
                alt="BHAG PRIX event film preview"
                loading="lazy"
              />
              <button
                type="button"
                className="bp-ch06-overlay-btn"
                onClick={() => setModalOpen(true)}
              >
                <Play size={13} strokeWidth={1.5} />
                <span>PLAY FULL FILM</span>
              </button>
            </div>
            <div className="bp-ch06-caption">
              <span className="mono" style={{ fontSize: 10, color: '#E4573D' }}>
                FEATURE FILM / 1080P
              </span>
              <h3 className="display" style={{ fontSize: 18, color: '#E8E4E2' }}>
                BHAG PRIX TEASER
              </h3>
              <span className="mono" style={{ fontSize: 10, color: '#9A9590' }}>
                CLICK TO STREAM · ON-DEMAND
              </span>
            </div>
          </article>

          {/* Real BHAG Crosshatch Photography Reels */}
          {OFFTRACK_ITEMS.map((item) => (
            <article key={item.id} className="bp-ch06-reel-card">
              <div className="bp-ch06-media-box">
                <img src={item.img} alt={item.title} loading="lazy" />
              </div>
              <div className="bp-ch06-caption">
                <span className="mono" style={{ fontSize: 10, color: '#E4573D' }}>
                  {item.code}
                </span>
                <h3 className="display" style={{ fontSize: 18, color: '#E8E4E2' }}>
                  {item.title}
                </h3>
                <span className="mono" style={{ fontSize: 10, color: '#9A9590' }}>
                  {item.caption}
                </span>
              </div>
            </article>
          ))}
        </div>
        </div>

        {/* Curated BHAG PRIX Photo Gallery (slides in from alternating sides on scroll) */}
        <div style={{ marginTop: 48, borderTop: '1px solid #2A2625', paddingTop: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <span className="mono" style={{ fontSize: 11, color: '#E4573D' }} data-reveal="left">
              RACE ARCHIVE / PHOTO WALL
            </span>
            <span className="mono" style={{ fontSize: 10, color: '#9A9590' }} data-reveal="right">
              {GALLERY_PHOTOS.length} FRAMES · CORAL CROSSHATCH
            </span>
          </div>
          <div className="bp-ch06-photo-grid">
            {GALLERY_PHOTOS.map((photo, idx) => (
              <figure
                key={photo.src}
                className="bp-ch06-photo-tile"
                data-reveal={idx % 2 === 0 ? 'left' : 'right'}
              >
                <img src={photo.src} alt={photo.label} loading="lazy" />
                <figcaption className="bp-ch06-photo-cap">
                  <span style={{ color: '#E4573D', marginRight: 6 }}>{photo.tag}</span>
                  <span>{photo.label}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>

      {/* Full Film Modal Player */}
      {modalOpen && (
        <div
          className="bp-ch06-modal"
          role="dialog"
          aria-modal="true"
          aria-label="BHAG PRIX Hero Event Film"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="bp-ch06-modal-inner">
            <div className="bp-ch06-modal-bar">
              <span className="mono" style={{ fontSize: 11, color: '#E8E4E2' }}>
                BHAG PRIX / OFFICIAL TEASER FILM
              </span>
              <button
                type="button"
                className="bp-ch06-close"
                onClick={() => setModalOpen(false)}
                aria-label="Close video player"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>
            <div style={{ width: '100%', aspectRatio: '16 / 9', background: '#050505' }}>
              <video
                src="/assets/videos/bhag-hero-01.mp4"
                poster="/assets/images/jln-poster.jpg"
                controls
                autoPlay
                playsInline
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
