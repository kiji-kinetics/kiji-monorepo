import type { GrainFieldName } from '@seams-internal/grain-field';
import type { MessageKey } from '@/i18n/catalog';

export type SiteProduct = {
  id: 'pantry' | 'gantry' | 'checkout';
  title: string;
  description: MessageKey;
  to: string;
  field: GrainFieldName;
};

/* The products that the Products menu, the footer and the hero's product links
   show. Gantry has its band on the home page. Checkout has no page of its own
   yet: its link opens the Pantry suite, which starts with the shop. */
export const siteProducts: readonly SiteProduct[] = [
  {
    id: 'pantry',
    title: 'Kiji Pantry',
    description: 'satyrNav',
    to: '/ecommerce',
    field: 'azure-coral',
  },
  {
    id: 'gantry',
    title: 'Kiji Gantry',
    description: 'gantryNav',
    to: '/#gantry',
    field: 'apricot-beam',
  },
  {
    id: 'checkout',
    title: 'Kiji Checkout',
    description: 'checkoutNav',
    to: '/ecommerce#suite',
    field: 'teal-peach',
  },
];
