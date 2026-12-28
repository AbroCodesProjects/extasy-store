import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import slugify from 'slugify';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { productImageUrl, storeProductImages } from '../lib/productMedia.js';

const router = Router();

const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads', 'products');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB
  fileFilter: (_req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|gif/;
    const ok = allowed.test(path.extname(file.originalname).toLowerCase()) && allowed.test(file.mimetype.split('/')[1]);
    cb(null, ok);
  },
});

async function getFullProduct(id: number) {
  const products = await query<any[]>('SELECT * FROM products WHERE id = :id', { id });
  if (!products.length) return null;
  const product = products[0];
  const colors = await query<any[]>('SELECT * FROM product_colors WHERE product_id = :id ORDER BY id', { id });
  const images = await query<any[]>(
    'SELECT * FROM product_images WHERE product_id = :id ORDER BY sort_order, id',
    { id }
  );
  const sizes = await query<any[]>('SELECT size, stock FROM product_sizes WHERE product_id = :id', { id });
  return {
    ...product,
    price: Number(product.price),
    compareAtPrice: product.compare_at_price ? Number(product.compare_at_price) : null,
    colors: colors.map((c: any) => ({
      id: c.id,
      name: c.name,
      hex: c.hex,
      images: images.filter((img: any) => img.color_id === c.id).map((img: any) => ({
        id: img.id,
        url: productImageUrl(img.url),
        alt: img.alt_text,
        isPrimary: !!img.is_primary,
      })),
    })),
    // also expose general images (no color)
    images: images
      .filter((img: any) => !img.color_id)
      .map((img: any) => ({
        id: img.id,
        url: productImageUrl(img.url),
        alt: img.alt_text,
        isPrimary: !!img.is_primary,
      })),
    sizes: sizes.map((s: any) => s.size),
    sizeStock: sizes.reduce((acc: any, s: any) => ({ ...acc, [s.size]: s.stock }), {}),
  };
}

// Public list
router.get('/', async (req, res) => {
  try {
    const { category, isNew, featured, search, limit = '50', offset = '0' } = req.query;
    let sql = 'SELECT id, name, slug, short_description, price, category, is_new, is_featured, in_stock FROM products WHERE 1=1';
    const params: any = {};
    if (category) {
      sql += ' AND category = :category';
      params.category = category;
    }
    if (isNew === 'true') sql += ' AND is_new = 1';
    if (featured === 'true') sql += ' AND is_featured = 1';
    if (search) {
      sql += ' AND (name LIKE :q OR short_description LIKE :q)';
      params.q = `%${search}%`;
    }
    sql += ' ORDER BY is_featured DESC, created_at DESC LIMIT :limit OFFSET :offset';
    params.limit = Number(limit);
    params.offset = Number(offset);

    const rows = await query<any[]>(sql, params);
    // attach primary image + colors for cards
    const enriched = await Promise.all(
      rows.map(async (p) => {
        const imgs = await query<any[]>(
          'SELECT url FROM product_images WHERE product_id = :id ORDER BY is_primary DESC, sort_order LIMIT 2',
          { id: p.id }
        );
        const colors = await query<any[]>('SELECT name, hex FROM product_colors WHERE product_id = :id', { id: p.id });
        return {
          ...p,
          price: Number(p.price),
          images: imgs.map((i) => productImageUrl(i.url)),
          colors,
        };
      })
    );
    res.json(enriched);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// Public single by slug
router.get('/slug/:slug', async (req, res) => {
  try {
    const rows = await query<any[]>('SELECT id FROM products WHERE slug = :slug', { slug: req.params.slug });
    if (!rows.length) return res.status(404).json({ error: 'Product not found' });
    const full = await getFullProduct(rows[0].id);
    res.json(full);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// Admin: create product (with colors + images)
router.post('/', authenticate, requireAdmin, upload.array('images', 12), async (req, res) => {
  try {
    const body = req.body;
    const name = body.name?.trim();
    if (!name || !body.price || !body.category) {
      return res.status(400).json({ error: 'name, price, category required' });
    }
    const slug = body.slug || slugify(name, { lower: true, strict: true });
    const result = await query<any>(
      `INSERT INTO products (name, slug, description, short_description, price, compare_at_price, category, fabric, care, fit_notes, in_stock, is_new, is_featured)
       VALUES (:name, :slug, :description, :shortDescription, :price, :compareAt, :category, :fabric, :care, :fitNotes, :inStock, :isNew, :isFeatured)`,
      {
        name,
        slug,
        description: body.description || null,
        shortDescription: body.shortDescription || null,
        price: Number(body.price),
        compareAt: body.compareAtPrice ? Number(body.compareAtPrice) : null,
        category: body.category,
        fabric: body.fabric || null,
        care: body.care || null,
        fitNotes: body.fitNotes || null,
        inStock: body.inStock !== 'false' && body.inStock !== false,
        isNew: body.isNew === 'true' || body.isNew === true,
        isFeatured: body.isFeatured === 'true' || body.isFeatured === true,
      }
    );
    const productId = result.insertId;

    // sizes
    const sizes = body.sizes ? (typeof body.sizes === 'string' ? JSON.parse(body.sizes) : body.sizes) : ['S', 'M', 'L', 'XL'];
    for (const size of sizes) {
      await query('INSERT INTO product_sizes (product_id, size, stock) VALUES (:pid, :size, :stock)', {
        pid: productId,
        size,
        stock: Number(body.stock) || 10,
      });
    }

    // colors (JSON array of {name, hex})
    let colors: { name: string; hex: string }[] = [];
    if (body.colors) {
      colors = typeof body.colors === 'string' ? JSON.parse(body.colors) : body.colors;
    }
    const colorIds: number[] = [];
    for (const c of colors) {
      const cr = await query<any>(
        'INSERT INTO product_colors (product_id, name, hex) VALUES (:pid, :name, :hex)',
        { pid: productId, name: c.name, hex: c.hex }
      );
      colorIds.push(cr.insertId);
    }

    // images: files uploaded + optional colorIndex mapping via body.imageColorIndexes (JSON array matching file order)
    const files = (req.files as Express.Multer.File[]) || [];
    const imageUrls = await storeProductImages(files);
    let colorIndexes: (number | null)[] = [];
    if (body.imageColorIndexes) {
      colorIndexes = typeof body.imageColorIndexes === 'string' ? JSON.parse(body.imageColorIndexes) : body.imageColorIndexes;
    }
    for (let i = 0; i < files.length; i++) {
      const colorIdx = colorIndexes[i] ?? null;
      const colorId = colorIdx !== null && colorIds[colorIdx] ? colorIds[colorIdx] : null;
      await query(
        'INSERT INTO product_images (product_id, color_id, url, sort_order, is_primary) VALUES (:pid, :cid, :url, :sort, :primary)',
        {
          pid: productId,
          cid: colorId,
          url: imageUrls[i],
          sort: i,
          primary: i === 0,
        }
      );
    }

    const full = await getFullProduct(productId);
    res.status(201).json(full);
  } catch (err: any) {
    console.error(err);
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Slug already exists' });
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// Admin update
router.put('/:id', authenticate, requireAdmin, upload.array('images', 12), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const body = req.body;
    const [existingProduct] = await query<any[]>('SELECT id FROM products WHERE id = :id', { id });
    if (!existingProduct) return res.status(404).json({ error: 'Product not found' });

    const colors = body.colors !== undefined
      ? (typeof body.colors === 'string' ? JSON.parse(body.colors) : body.colors)
      : undefined;
    const sizes = body.sizes !== undefined
      ? (typeof body.sizes === 'string' ? JSON.parse(body.sizes) : body.sizes)
      : undefined;
    const files = (req.files as Express.Multer.File[]) || [];
    const colorIndexes = body.imageColorIndexes
      ? (typeof body.imageColorIndexes === 'string' ? JSON.parse(body.imageColorIndexes) : body.imageColorIndexes)
      : [];
    const replaceImages = body.replaceImages === 'true' || body.replaceImages === true;
    if (replaceImages && files.length === 0) {
      return res.status(400).json({ error: 'Select at least one image to replace the existing photos' });
    }
    const imageUrls = await storeProductImages(files);

    await query(
      `UPDATE products SET
        name = COALESCE(:name, name),
        description = COALESCE(:description, description),
        short_description = COALESCE(:shortDescription, short_description),
        price = COALESCE(:price, price),
        category = COALESCE(:category, category),
        fabric = COALESCE(:fabric, fabric),
        care = COALESCE(:care, care),
        fit_notes = COALESCE(:fitNotes, fit_notes),
        in_stock = COALESCE(:inStock, in_stock),
        is_new = COALESCE(:isNew, is_new),
        is_featured = COALESCE(:isFeatured, is_featured)
       WHERE id = :id`,
      {
        id,
        name: body.name || null,
        description: body.description ?? null,
        shortDescription: body.shortDescription ?? null,
        price: body.price ? Number(body.price) : null,
        category: body.category || null,
        fabric: body.fabric ?? null,
        care: body.care ?? null,
        fitNotes: body.fitNotes ?? null,
        inStock: body.inStock !== undefined ? body.inStock !== 'false' && body.inStock !== false : null,
        isNew: body.isNew !== undefined ? body.isNew === 'true' || body.isNew === true : null,
        isFeatured: body.isFeatured !== undefined ? body.isFeatured === 'true' || body.isFeatured === true : null,
      }
    );

    let colorIds: number[] | undefined;
    if (colors !== undefined) {
      const currentColors = await query<any[]>('SELECT id FROM product_colors WHERE product_id = :id', { id });
      const retainedColorIds = new Set<number>();
      colorIds = [];

      for (const color of colors) {
        const colorId = Number(color.id);
        const existingColor = currentColors.find((current) => current.id === colorId);
        if (existingColor) {
          await query(
            'UPDATE product_colors SET name = :name, hex = :hex WHERE id = :colorId AND product_id = :id',
            { id, colorId, name: color.name, hex: color.hex }
          );
          retainedColorIds.add(colorId);
          colorIds.push(colorId);
        } else {
          const result = await query<any>(
            'INSERT INTO product_colors (product_id, name, hex) VALUES (:id, :name, :hex)',
            { id, name: color.name, hex: color.hex }
          );
          colorIds.push(result.insertId);
        }
      }

      for (const current of currentColors) {
        if (!retainedColorIds.has(current.id)) {
          await query(
            'UPDATE product_images SET color_id = NULL WHERE product_id = :id AND color_id = :colorId',
            { id, colorId: current.id }
          );
          await query('DELETE FROM product_colors WHERE id = :colorId AND product_id = :id', {
            id,
            colorId: current.id,
          });
        }
      }
    }

    if (sizes !== undefined) {
      const currentSizes = await query<any[]>('SELECT size FROM product_sizes WHERE product_id = :id', { id });
      const currentSizeNames = new Set(currentSizes.map((row) => row.size));
      const requestedSizeNames = new Set<string>(sizes);

      for (const row of currentSizes) {
        if (!requestedSizeNames.has(row.size)) {
          await query('DELETE FROM product_sizes WHERE product_id = :id AND size = :size', {
            id,
            size: row.size,
          });
        }
      }
      for (const size of sizes) {
        if (!currentSizeNames.has(size)) {
          await query('INSERT INTO product_sizes (product_id, size, stock) VALUES (:id, :size, 10)', {
            id,
            size,
          });
        }
      }
    }

    if (replaceImages) {
      await query('DELETE FROM product_images WHERE product_id = :id', { id });
    }

    for (let i = 0; i < files.length; i++) {
      const colorIndex = colorIndexes[i] ?? null;
      const colorId = colorIndex !== null && colorIds?.[colorIndex] ? colorIds[colorIndex] : null;
      await query(
        'INSERT INTO product_images (product_id, color_id, url, sort_order, is_primary) VALUES (:pid, :colorId, :url, :sort, :primary)',
        {
          pid: id,
          colorId,
          url: imageUrls[i],
          sort: replaceImages ? i : 100 + i,
          primary: replaceImages && i === 0,
        }
      );
    }

    const full = await getFullProduct(id);
    res.json(full);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// Admin delete
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    // remove image files
    const imgs = await query<any[]>('SELECT url FROM product_images WHERE product_id = :id', { id });
    for (const img of imgs) {
      const fp = path.join(uploadDir, path.basename(img.url));
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }
    await query('DELETE FROM products WHERE id = :id', { id });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// Admin list all (with more detail)
router.get('/admin/all', authenticate, requireAdmin, async (_req, res) => {
  try {
    const rows = await query<any[]>('SELECT * FROM products ORDER BY created_at DESC');
    const enriched = await Promise.all(rows.map((p) => getFullProduct(p.id)));
    res.json(enriched);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed' });
  }
});

export default router;
