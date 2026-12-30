import type { RailGarment } from '@/components/ui/product-rail-gallery';
import type { WardrobeCategory } from '@/lib/scrub';

export interface CuratedRailProduct extends RailGarment {
  category: Exclude<WardrobeCategory, 'all'>;
}

export const NOCTURNE_RAIL_PRODUCTS: readonly CuratedRailProduct[] = [
  {
    id: 'chalk-turtleneck',
    name: 'Cashmere Turtleneck',
    subtitle: 'Chalk Ivory',
    description:
      'Heavyweight Scottish ribbed cashmere knit sculpted for soft plaster luminance against obsidian shadow.',
    kind: 'knit',
    category: 'knitwear',
    categoryLabel: 'Knitwear & Jersey',
    color: '#EAE5DA',
    tag: '$1,180',
    details: ['4-ply cashmere', 'Rolled saddle neck', 'Edition of 30'],
    image: '/assets/rail/chalk-turtleneck.webp',
  },
  {
    id: 'obsidian-overcoat',
    name: 'Column Overcoat',
    subtitle: 'Obsidian Wool',
    description:
      'Floor-sweeping double-faced virgin wool overcoat cut with architectural shoulders and horn closures.',
    kind: 'coat',
    category: 'outerwear',
    categoryLabel: 'Outerwear',
    color: '#141416',
    tag: '$2,650',
    details: ['Double-faced wool', 'Hand-finished seams', 'Atelier Proof 02'],
    image: '/assets/rail/obsidian-overcoat.webp',
  },
  {
    id: 'slate-blazer',
    name: 'Peak-Lapel Blazer',
    subtitle: 'Pewter Slate',
    description:
      'Tailored six-button double-breasted wool jacket designed for balanced mid-tone contrast on 35mm.',
    kind: 'jacket',
    category: 'tailoring',
    categoryLabel: 'Shirting & Tailoring',
    color: '#4F575F',
    tag: '$1,840',
    details: ['Brushed flannel', 'Full canvas body', 'Edition of 24'],
    image: '/assets/rail/slate-blazer.webp',
  },
  {
    id: 'umber-overshirt',
    name: 'Silk Overshirt',
    subtitle: 'Smoked Oxblood',
    description:
      'Lustrous heavy silk-twill overshirt with twin bellows pockets and concealed horn placket.',
    kind: 'shirt',
    category: 'tailoring',
    categoryLabel: 'Shirting & Tailoring',
    color: '#3D2622',
    tag: '$980',
    details: ['32-momme silk twill', 'Concealed placket', 'Numbered Run'],
    image: '/assets/rail/umber-overshirt.webp',
  },
  {
    id: 'ecru-shirt',
    name: 'Gallery Shirt',
    subtitle: 'Warm Ecru',
    description:
      'Crisp 120s washed cotton overshirt delivering quiet tonal separation against hard directional light.',
    kind: 'shirt',
    category: 'tailoring',
    categoryLabel: 'Shirting & Tailoring',
    color: '#DDD7CB',
    tag: '$640',
    details: ['120s long-staple cotton', 'Extended cuff', 'Archive Staple'],
    image: '/assets/rail/ecru-shirt.webp',
  },
  {
    id: 'leather-blazer',
    name: 'Tailored Leather Jacket',
    subtitle: 'Noir Lambskin',
    description:
      'Full-grain matte Italian lambskin jacket cut on a sharp single-breasted savile block.',
    kind: 'jacket',
    category: 'outerwear',
    categoryLabel: 'Outerwear',
    color: '#19191B',
    tag: '$3,200',
    details: ['Full-grain lambskin', 'Cupro twill lining', 'Edition of 15'],
    image: '/assets/rail/leather-blazer.webp',
  },
  {
    id: 'stone-trench',
    name: 'Monolith Overcoat',
    subtitle: 'Ash Stone',
    description:
      'Longline gabardine coat calibrated for architectural edge definition against raw concrete walls.',
    kind: 'coat',
    category: 'outerwear',
    categoryLabel: 'Outerwear',
    color: '#766E64',
    tag: '$2,390',
    details: ['Brushed gabardine', 'Ticket flap pocket', 'Edition of 20'],
    image: '/assets/rail/stone-trench.webp',
  },
  {
    id: 'bronze-tee',
    name: 'Atelier Tee',
    subtitle: 'Smoked Bronze',
    description:
      'Heavyweight combed jersey garment-dyed in muted bronze-taupe for understated mid-tone relief.',
    kind: 'tee',
    category: 'knitwear',
    categoryLabel: 'Knitwear & Jersey',
    color: '#5C5042',
    tag: '$340',
    details: ['280 gsm cotton', 'Double-bound collar', 'Edition of 50'],
    image: '/assets/rail/bronze-tee.webp',
  },
  {
    id: 'pewter-knit',
    name: 'Alpaca Crewneck',
    subtitle: 'Charcoal Pewter',
    description:
      'Brushed fine-gauge alpaca sweater catching subtle tungsten rim light across every raised rib.',
    kind: 'knit',
    category: 'knitwear',
    categoryLabel: 'Knitwear & Jersey',
    color: '#4B4C4F',
    tag: '$890',
    details: ['Brushed Suri alpaca', 'Ribbed cuffs & hem', 'Edition of 35'],
    image: '/assets/rail/pewter-knit.webp',
  },
  {
    id: 'espresso-trench',
    name: 'Belted Storm Trench',
    subtitle: 'Waxed Umber',
    description:
      'Water-repellent waxed cotton trench finished with storm flap, buckled belt, and horn hardware.',
    kind: 'coat',
    category: 'outerwear',
    categoryLabel: 'Outerwear',
    color: '#342B24',
    tag: '$2,480',
    details: ['Waxed gabardine', 'Detachable storm belt', 'Atelier Proof 08'],
    image: '/assets/rail/espresso-trench.webp',
  },
] as const;

export function filterRailProducts(
  items: readonly CuratedRailProduct[],
  category: WardrobeCategory
): readonly CuratedRailProduct[] {
  if (category === 'all') return items;
  return items.filter((item) => item.category === category);
}
