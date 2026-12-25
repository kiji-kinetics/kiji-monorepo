import { translate, type Translate } from '@/i18n/catalog';
import type { Locale } from '@/i18n/locale';
import { siteProducts, type SiteProduct } from '@/shared/siteProducts';
import { Bot, ShoppingBag, Store } from 'lucide-react';
import {
  aboutMenu,
  CONTACT_LINK_TARGET,
  type DropdownPane,
  type MenuRow,
  type SiteNavbarConfig,
} from '@seams-internal/site-navbar';

/* The Products menu shows the shared product list. The Documentation menu
   points at the docs site of Kiji (`docsOrigin` in targets.json), which has one
   part for Pantry and one for Gantry. These parts are in English and in
   Japanese, and a link opens the page in the language of the reader
   (`siteRouting.ts`). The site shows no pricing for now. */

const productIcons: Record<SiteProduct['id'], MenuRow['icon']> = {
  pantry: Store,
  gantry: Bot,
  checkout: ShoppingBag,
};

/* The header button opens the Pantry app. The shared navbar names this slot
   "dashboard", because the Wallet site uses it for the Wallet console. */
const PANTRY_APP_URL = 'https://pantry.kiji.sh/';

/* The 'documentation' pane id historically maps to the "Products" trigger and
   vice versa; ids are kept stable so aria wiring and pane ordering don't churn. */
function documentationDropdownPane(t: Translate): DropdownPane {
  return {
    id: 'documentation',
    label: t('products'),
    kicker: t('products'),
    rows: siteProducts.map((product) => ({
      title: product.title,
      description: t(product.description),
      to: product.to,
      icon: productIcons[product.id],
      field: product.field,
    })),
    highlight: {
      title: t('satyrTour'),
      description: t('satyrTourCopy'),
      to: '/ecommerce',
      field: 'azure-coral',
    },
    footerLinks: [{ label: t('talkUs'), to: CONTACT_LINK_TARGET }],
  };
}

function productsDropdownPane(t: Translate): DropdownPane {
  return {
    id: 'products',
    label: t('documentation'),
    kicker: t('documentation'),
    rows: [
      {
        title: 'Kiji Pantry',
        description: t('pantryDocsCopy'),
        to: '/docs/pantry',
        icon: productIcons.pantry,
        field: 'azure-coral',
      },
      {
        title: 'Kiji Gantry',
        description: t('gantryDocsCopy'),
        to: '/docs/gantry',
        icon: productIcons.gantry,
        field: 'apricot-beam',
      },
    ],
    highlight: {
      title: t('howPantryWorks'),
      description: t('howPantryWorksCopy'),
      to: '/docs/pantry/how-it-works',
      field: 'slate-amber',
    },
    footerLinks: [
      { label: t('readDocs'), to: '/docs/' },
      { label: t('architecture'), to: '/docs/concepts/architecture' },
    ],
  };
}

export function getSiteNavbarConfig(locale: Locale): SiteNavbarConfig {
  const t = translate.bind(null, locale);
  const about = aboutMenu(locale, 'Kiji');
  return {
    labels: {
      primary: t('primary'),
      home: t('kijiHome'),
      dashboard: t('accessPantry'),
      openMenu: t('openMenu'),
      closeMenu: t('closeMenu'),
      ...about.labels,
    },
    panes: {
      products: productsDropdownPane(t),
      documentation: documentationDropdownPane(t),
      about: about.pane,
    },
    homeHref: '/',
    aboutHref: about.href,
    dashboardHref: PANTRY_APP_URL,
  };
}
