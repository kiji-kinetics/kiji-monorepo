import React from 'react';
import { KIJI_BRAND_ASSETS } from '@/context/kijiBranding';

export type KijiWordmarkProps = {
  /** Height of the complete wordmark and symbol. */
  height?: number;
  className?: string;
  style?: React.CSSProperties;
};

const KijiWordmark: React.FC<KijiWordmarkProps> = ({ height = 28, className, style }) => (
  <span
    role="img"
    aria-label="Kiji Kinetics"
    className={['kiji-wordmark', className].filter(Boolean).join(' ')}
    style={{
      height,
      width: height * KIJI_BRAND_ASSETS.wordmarkRatio,
      maskImage: `url("${KIJI_BRAND_ASSETS.wordmark}")`,
      ...style,
    }}
  />
);

export default KijiWordmark;
