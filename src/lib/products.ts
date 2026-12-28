import type { Category, Product, Size } from '../types';
import { mediaUrl } from './api';

export function mapApiProduct(p: any): Product {
  const images = (p.images || []).map((image: any) =>
    typeof image === 'string' ? mediaUrl(image) : mediaUrl(image.url || image)
  );
  const colorImages = (p.colors || []).flatMap((color: any) =>
    (color.images || []).map((image: any) => mediaUrl(image.url || image))
  );
  const allImages = [...images, ...colorImages].filter(Boolean);

  return {
    id: String(p.id),
    name: p.name,
    slug: p.slug,
    price: Number(p.price),
    description: p.description || '',
    shortDescription: p.short_description || p.shortDescription || '',
    category: p.category as Category,
    colors: (p.colors || []).map((color: any) => ({ name: color.name, hex: color.hex })),
    sizes: (p.sizes || ['S', 'M', 'L', 'XL']) as Size[],
    images: allImages.length
      ? allImages
      : ['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&q=80'],
    tags: [],
    fabric: p.fabric || '',
    care: p.care || '',
    fitNotes: p.fit_notes || p.fitNotes || '',
    inStock: p.in_stock !== false && p.inStock !== false,
    isNew: !!p.is_new || !!p.isNew,
    isFeatured: !!p.is_featured || !!p.isFeatured,
  };
}
