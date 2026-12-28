export type Size = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export type Category = 'tees' | 'hoodies' | 'bottoms' | 'outerwear' | 'accessories';

export interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number;
  description: string;
  shortDescription: string;
  category: Category;
  colors: ProductColor[];
  sizes: Size[];
  images: string[];
  tags: string[];
  fabric: string;
  care: string;
  fitNotes: string;
  inStock: boolean;
  isNew?: boolean;
  isFeatured?: boolean;
}

export interface ProductColor {
  name: string;
  hex: string;
  images?: string[]; // optional per-color images
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  size: Size;
  color: string;
  colorHex: string;
  image: string;
  quantity: number;
}

export interface WishlistItem {
  productId: string;
  addedAt: number;
}

export type SortOption = 'featured' | 'newest' | 'price-asc' | 'price-desc';

export interface Filters {
  categories: Category[];
  sizes: Size[];
  colors: string[];
  priceMin: number;
  priceMax: number;
}
