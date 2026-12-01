import { translate, type Translate } from '@/i18n/catalog';
import type { Locale } from '@/i18n/locale';
import { siteProducts, type SiteProduct } from '@/shared/siteProducts';
import { Bot, ShoppingBag, Store, Wallet } from 'lucide-react';
import {
  aboutMenu,
  CONTACT_LINK_TARGET,
  type DropdownPane,
  type MenuRow,
  type SiteNavbarConfig,
} from '@seams-internal/site-navbar';

/* The Products menu shows the shared product list. The Documentation menu still
   points at the docs site, which holds the Wallet docs; Pantry and Kitchen have
   placeholder paths there. The site shows no pricing for now. */
const docsLinks = {
  satyr: '/docs/satyr/',
  kitchen: '/docs/kitchen/',
  wallet: '/docs/',
} as const;

const productIcons: Record<SiteProduct['id'], MenuRow['icon']> = {
  pantry: Store,
  gantry: Bot,
  checkout: ShoppingBag,
};

/* The header button opens the Pantry app. The shared navbar names this slot
   "dashboard", because the Wallet site uses it for the Wallet console. */
const PANTRY_APP_URL = 'https://pantry.kiji.sh/';

const SATYR_KITCHEN = 'Kitchen';
const SEAMS_WALLET = 'Seams Wallet';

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
        title: t('satyrProduct'),
        description: t('satyrDocs'),
        to: docsLinks.satyr,
        icon: Store,
        field: 'azure-coral',
      },
      {
        title: SATYR_KITCHEN,
        description: t('bakeryDocs'),
        to: docsLinks.kitchen,
        icon: Bot,
        field: 'apricot-beam',
      },
      {
        title: SEAMS_WALLET,
        description: t('getStartedCopy'),
        to: docsLinks.wallet,
        icon: Wallet,
        field: 'teal-peach',
      },
    ],
    highlight: {
      title: t('architecture'),
      description: t('architectureCopy'),
      to: '/docs/concepts/architecture',
      field: 'slate-amber',
    },
    footerLinks: [
      { label: t('readDocs'), to: docsLinks.wallet },
      { label: t('releases'), to: '/docs/releases' },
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
