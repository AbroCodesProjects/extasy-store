import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireAdmin);

router.get('/stats', async (_req, res) => {
  try {
    const [products] = await query<any[]>('SELECT COUNT(*) as count FROM products');
    const [users] = await query<any[]>('SELECT COUNT(*) as count FROM users');
    const [orders] = await query<any[]>(
      `SELECT COUNT(*) as count,
              COALESCE(SUM(CASE WHEN status IN ('paid','processing','shipped','delivered') THEN total ELSE 0 END),0) as revenue,
              COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END),0) as pending
       FROM orders`
    );
    const recentOrders = await query<any[]>(
      'SELECT id, order_number, email, total, status, currency, paid_at, created_at FROM orders ORDER BY created_at DESC LIMIT 12'
    );
    const lowStock = await query<any[]>(
      `SELECT p.name, ps.size, ps.stock 
       FROM product_sizes ps JOIN products p ON p.id = ps.product_id 
       WHERE ps.stock < 5 ORDER BY ps.stock ASC LIMIT 10`
    );
    res.json({
      productCount: products.count,
      userCount: users.count,
      orderCount: orders.count,
      revenue: Number(orders.revenue),
      pendingPayments: Number(orders.pending),
      currency: 'NGN',
      recentOrders: recentOrders.map((o: any) => ({ ...o, total: Number(o.total) })),
      lowStock,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Stats failed' });
  }
});

router.get('/users', async (_req, res) => {
  try {
    const rows = await query<any[]>('SELECT id, email, name, role, created_at FROM users ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed' });
  }
});

router.get('/orders', async (_req, res) => {
  try {
    const rows = await query<any[]>('SELECT * FROM orders ORDER BY created_at DESC LIMIT 100');
    res.json(rows.map((r: any) => ({ ...r, total: Number(r.total), subtotal: Number(r.subtotal) })));
  } catch (err) {
    res.status(500).json({ error: 'Failed' });
  }
});

export default router;
