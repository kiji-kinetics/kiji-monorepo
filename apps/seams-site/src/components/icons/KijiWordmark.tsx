import React from 'react';
import { KIJI_BRAND_ASSETS } from '@/context/kijiBranding';

export type KijiWordmarkProps = {
  /** Height of the complete wordmark and symbol. */
  height?: number;
  className?: string;
  style?: React.CSSProperties;
};

/** The mark and the name in plain text, in one colour. */
const KijiWordmark: React.FC<KijiWordmarkProps> = ({ height = 28, className, style }) => (
  <span
    role="img"
    aria-label="Kiji Kinetics"
    className={['kiji-wordmark', className].filter(Boolean).join(' ')}
    /* the shared navbar's class sets display: block, so this is an inline style */
    style={{ display: 'inline-flex', height, fontSize: height * 0.78, ...style }}
  >
    <span
      aria-hidden="true"
      className="kiji-wordmark__mark"
      style={{
        height,
        width: height * KIJI_BRAND_ASSETS.markMonoRatio,
        maskImage: `url("${KIJI_BRAND_ASSETS.markMono}")`,
      }}
    />
    <span aria-hidden="true" className="kiji-wordmark__name">
      Kiji
    </span>
  </span>
);

export default KijiWordmark;
