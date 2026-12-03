import React from 'react';

export type KijiWordmarkProps = {
  /** Height of the complete wordmark and symbol. */
  height?: number;
  className?: string;
  style?: React.CSSProperties;
};

/** Kiji Kinetics primary wordmark: Katakana キ mark + outlined Hanken Grotesk Kiji (from kiji-logo-pack). */
const KijiWordmark: React.FC<KijiWordmarkProps> = ({ height = 28, className, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="8 5 144 66"
    role="img"
    aria-label="Kiji Kinetics"
    className={['kiji-wordmark', className].filter(Boolean).join(' ')}
    style={{ display: 'inline-block', height, width: 'auto', ...style }}
  >
    <svg x="8" y="6.308" width="48.604" height="49.292" viewBox="10.8 10.5 42.4 43" fill="currentColor">
      <path d="M 24.953 10.5 L 31.953 10.5 L 33.659 20.843 L 50 18.31 L 50 24.91 L 34.721 27.278 L 39.047 53.5 L 32.047 53.5 L 30.309 42.962 L 10.8 45.986 L 10.8 39.386 L 29.247 36.527 Z" />
      <path d="M 14 23.89 L 23.128 22.475 L 24.19 28.911 L 14 30.49 Z" />
      <path d="M 39.778 34.894 L 53.2 32.814 L 53.2 39.414 L 40.839 41.33 Z" />
    </svg>
    <g fill="currentColor" transform="translate(64.099 55) scale(0.068 -0.068)">
      <path d="M71 0V697H187V385L483 697H638L372 426L640 0H504L288 341L187 238V0Z" />
      <g transform="translate(617 0)">
        <path d="M64 0V493H175V0ZM59 574V697H180V574Z" />
      </g>
      <g transform="translate(854 0)">
        <path d="M60 -213Q41 -213 18.5 -209.0Q-4 -205 -25 -199V-103Q-11 -106 0.5 -108.0Q12 -110 19 -110Q41 -110 52.5 -99.5Q64 -89 64 -58V493H175V-88Q175 -153 143.0 -183.0Q111 -213 60 -213ZM59 574V697H180V574Z" />
      </g>
      <g transform="translate(1085 0)">
        <path d="M64 0V493H175V0ZM59 574V697H180V574Z" />
      </g>
    </g>
  </svg>
);

export default KijiWordmark;
