import type { Product } from '../types';

/** Empty catalog — all products come from the database via the API. */
export const products: Product[] = [];

export const categories = [
  { id: 'tees' as const, name: 'Tees', description: 'Heavyweight basics' },
  { id: 'hoodies' as const, name: 'Hoodies', description: 'Fleece & french terry' },
  { id: 'bottoms' as const, name: 'Bottoms', description: 'Trousers & cargos' },
  { id: 'outerwear' as const, name: 'Outerwear', description: 'Shells & layers' },
  { id: 'accessories' as const, name: 'Accessories', description: 'Bags, caps & more' },
];

export function getProductBySlug(_slug: string): Product | undefined {
  return undefined;
}

export function getRelatedProducts(_product: Product, _limit = 4): Product[] {
  return [];
}
