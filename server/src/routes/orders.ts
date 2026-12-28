import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

const BACHS_API_KEY = process.env.BACHS_API_KEY || '';
const BACHS_BASE = process.env.BACHS_BASE_URL || 'https://sandbox-api.bachs.io';
const FRONTEND_URL = process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173';
const NATIONWIDE_DELIVERY_FEE = 2000;

function orderNumber() {
  return `EXT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

/** Create pending order + Bachs checkout session, return checkout_url */
router.post('/checkout', async (req, res) => {
  try {
    const { email, name, phone, address, items } = req.body;
    if (!email || !items?.length) {
      return res.status(400).json({ error: 'email and items required' });
    }

    const subtotal = items.reduce((s: number, i: any) => s + Number(i.price) * Number(i.quantity), 0);
    const shippingFee = NATIONWIDE_DELIVERY_FEE;
    const total = subtotal + shippingFee;
    if (total < 100) {
      return res.status(400).json({ error: 'Minimum order is ₦100' });
    }

    const orderNum = orderNumber();
    const userId = (req as any).user?.id || null;

    const result = await query<any>(
      `INSERT INTO orders (user_id, order_number, email, status, subtotal, shipping, total, shipping_address, currency)
       VALUES (:userId, :orderNum, :email, 'pending', :subtotal, :shipping, :total, :addr, 'NGN')`,
      {
        userId,
        orderNum,
        email,
        subtotal,
        shipping: shippingFee,
        total,
        addr: JSON.stringify({ name, phone, address }),
      }
    );
    const orderId = result.insertId;

    for (const item of items) {
      await query(
        `INSERT INTO order_items (order_id, product_id, product_name, size, color, quantity, unit_price)
         VALUES (:oid, :pid, :name, :size, :color, :qty, :price)`,
        {
          oid: orderId,
          pid: item.productId || 0,
          name: item.name,
          size: item.size || 'M',
          color: item.color || '',
          qty: item.quantity,
          price: item.price,
        }
      );
    }

    // Bachs checkout session with dynamic NGN pricing
    if (!BACHS_API_KEY || BACHS_API_KEY.includes('REPLACE')) {
      // Dev fallback: mark as needing config
      return res.status(503).json({
        error: 'Payment gateway not configured. Set BACHS_API_KEY in server/.env',
        orderNumber: orderNum,
        orderId,
      });
    }

    const amountStr = total.toFixed(2);
    const bachsBody = {
      pricing: {
        currency: 'NGN',
        amount: amountStr,
      },
      billing_currency: 'NGN',
      customer: { email, name: name || email },
      success_url: `${FRONTEND_URL}/confirmation?order=${orderNum}&session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${FRONTEND_URL}/checkout?cancelled=1`,
      metadata: {
        order_id: String(orderId),
        order_number: orderNum,
      },
    };

    const bachsRes = await fetch(`${BACHS_BASE}/v1/checkout-sessions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${BACHS_API_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(bachsBody),
    });

    const bachsData: any = await bachsRes.json().catch(() => ({}));
    if (!bachsRes.ok) {
      console.error('Bachs error', bachsRes.status, bachsData);
      return res.status(502).json({
        error: bachsData?.message || bachsData?.error || 'Failed to create payment session',
        orderNumber: orderNum,
      });
    }

    const checkoutId = bachsData.checkout_id || bachsData.id;
    const checkoutUrl = bachsData.checkout_url || bachsData.url;

    await query(
      'UPDATE orders SET bachs_checkout_id = :cid WHERE id = :id',
      { cid: checkoutId, id: orderId }
    );

    res.json({
      orderId,
      orderNumber: orderNum,
      checkoutUrl,
      checkoutId,
      amount: total,
      currency: 'NGN',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Checkout failed' });
  }
});

/** Verify order payment status (used by confirmation page) */
router.get('/status/:orderNumber', async (req, res) => {
  try {
    const rows = await query<any[]>(
      'SELECT id, order_number, status, total, currency, paid_at, bachs_checkout_id FROM orders WHERE order_number = :n',
      { n: req.params.orderNumber }
    );
    if (!rows.length) return res.status(404).json({ error: 'Order not found' });
    const order = rows[0];

    // Optional: re-check Bachs if still pending and we have a session id
    if (order.status === 'pending' && order.bachs_checkout_id && BACHS_API_KEY && !BACHS_API_KEY.includes('REPLACE')) {
      try {
        const r = await fetch(`${BACHS_BASE}/v1/checkout-sessions/${order.bachs_checkout_id}`, {
          headers: { Authorization: `Bearer ${BACHS_API_KEY}`, Accept: 'application/json' },
        });
        if (r.ok) {
          const data: any = await r.json();
          const paid =
            data.status === 'completed' ||
            data.payment_status === 'paid' ||
            data.charge?.status === 'succeeded';
          if (paid) {
            await query(
              `UPDATE orders SET status = 'paid', paid_at = NOW(), bachs_payment_ref = :ref WHERE id = :id`,
              { ref: data.charge?.id || data.checkout_id || '', id: order.id }
            );
            order.status = 'paid';
            order.paid_at = new Date().toISOString();
          }
        }
      } catch (e) {
        console.error('Bachs verify error', e);
      }
    }

    res.json({
      orderNumber: order.order_number,
      status: order.status,
      total: Number(order.total),
      currency: order.currency || 'NGN',
      paidAt: order.paid_at,
      paid: order.status === 'paid' || order.status === 'processing' || order.status === 'shipped' || order.status === 'delivered',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed' });
  }
});

/** Bachs webhook — only mark paid when payment is confirmed */
router.post('/webhook/bachs', async (req, res) => {
  try {
    // Optionally verify signature with BACHS_WEBHOOK_SECRET when provided
    const event = req.body;
    const type = event?.type || event?.event || '';
    const data = event?.data || event;

    const isSuccess =
      type.includes('succeeded') ||
      type.includes('completed') ||
      data?.payment_status === 'paid' ||
      data?.status === 'completed' ||
      data?.charge?.status === 'succeeded';

    if (!isSuccess) {
      return res.json({ received: true, handled: false });
    }

    const meta = data?.metadata || {};
    const orderId = meta.order_id;
    const orderNumber = meta.order_number;
    const checkoutId = data?.checkout_id || data?.id;

    if (orderId) {
      await query(
        `UPDATE orders SET status = 'paid', paid_at = NOW(), bachs_payment_ref = :ref, bachs_checkout_id = COALESCE(bachs_checkout_id, :cid)
         WHERE id = :id AND status = 'pending'`,
        { ref: data?.charge?.id || checkoutId || '', cid: checkoutId || '', id: orderId }
      );
    } else if (orderNumber) {
      await query(
        `UPDATE orders SET status = 'paid', paid_at = NOW(), bachs_payment_ref = :ref
         WHERE order_number = :n AND status = 'pending'`,
        { ref: data?.charge?.id || checkoutId || '', n: orderNumber }
      );
    } else if (checkoutId) {
      await query(
        `UPDATE orders SET status = 'paid', paid_at = NOW(), bachs_payment_ref = :ref
         WHERE bachs_checkout_id = :cid AND status = 'pending'`,
        { ref: data?.charge?.id || checkoutId, cid: checkoutId }
      );
    }

    res.json({ received: true, handled: true });
  } catch (err) {
    console.error('Webhook error', err);
    res.status(500).json({ error: 'Webhook failed' });
  }
});

/** Admin: list payments / revenue */
router.get('/admin/payments', authenticate, requireAdmin, async (_req, res) => {
  try {
    const rows = await query<any[]>(
      `SELECT id, order_number, email, status, total, currency, bachs_checkout_id, bachs_payment_ref, paid_at, created_at
       FROM orders ORDER BY created_at DESC LIMIT 200`
    );
    const paid = rows.filter((r) => r.status === 'paid' || r.status === 'processing' || r.status === 'shipped' || r.status === 'delivered');
    const revenue = paid.reduce((s, r) => s + Number(r.total), 0);
    const pending = rows.filter((r) => r.status === 'pending').length;
    res.json({
      orders: rows.map((r) => ({
        ...r,
        total: Number(r.total),
      })),
      revenue,
      paidCount: paid.length,
      pendingCount: pending,
      currency: 'NGN',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed' });
  }
});

export default router;
