import React, { useEffect, useState } from 'react';
import { RACE_DATE_ISO } from '../../data/raceData';

export interface CountdownProps {
  /** ISO-8601 race start timestamp; defaults to RACE_DATE_ISO */
  targetIso?: string;
  className?: string;
  style?: React.CSSProperties;
}

interface TimeParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  isLive: boolean;
}

function getTimeParts(targetMs: number): TimeParts {
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: '00', hours: '00', minutes: '00', seconds: '00', isLive: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
    isLive: false,
  };
}

export const Countdown: React.FC<CountdownProps> = ({
  targetIso = RACE_DATE_ISO,
  className = '',
  style,
}) => {
  const targetMs = new Date(targetIso).getTime();
  const [parts, setParts] = useState<TimeParts>(() => getTimeParts(targetMs));

  useEffect(() => {
    setParts(getTimeParts(targetMs));
    const timer = window.setInterval(() => {
      setParts(getTimeParts(targetMs));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [targetMs]);

  const formatted = `${parts.days}:${parts.hours}:${parts.minutes}:${parts.seconds}`;

  return (
    <time
      dateTime={targetIso}
      aria-live="off"
      aria-label={
        parts.isLive
          ? 'Race time reached'
          : `${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes, ${parts.seconds} seconds until lights out`
      }
      className={`mono ${className}`.trim()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        fontSize: '12px',
        lineHeight: 1.2,
        letterSpacing: '0.14em',
        fontVariantNumeric: 'tabular-nums',
        color: '#E4573D',
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {parts.isLive ? '00:00:00:00' : formatted}
    </time>
  );
};

export default Countdown;
