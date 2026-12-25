import type { GrainFieldName } from '@seams-internal/grain-field';
import type { MessageKey } from '@/i18n/catalog';

export type SiteProduct = {
  id: 'pantry' | 'gantry' | 'agents';
  title: string;
  description: MessageKey;
  to: string;
  field: GrainFieldName;
};

/* The products that the Products menu, the footer and the hero's product links
   show. Gantry has its band on the home page. The Sous Chef agents have no page
   of their own: their link opens the band of the Pantry page that shows their
   workflows. */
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
    id: 'agents',
    title: 'Sous Chef Agents',
    description: 'agentsNav',
    to: '/ecommerce#workflows',
    field: 'mauve-ember',
  },
];
