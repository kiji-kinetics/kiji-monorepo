import React from 'react';
import { PortalShot, type PortalShotName } from '@/components/h2/PortalShot';
import '@/styles/h2-duo-tiles.css';

/* One whole Portal screen on a dot-cloud tile, for a panel of "From the shop to
   the oven". The panel's own words describe the screen, so the picture has no
   text for a screen reader. */
export function DuoTile({ shot }: { shot: PortalShotName }): React.JSX.Element {
  return (
    <div className="h2-duotile" aria-hidden>
      <PortalShot shot={shot} alt="" className="h2-duotile__shot" />
    </div>
  );
}
