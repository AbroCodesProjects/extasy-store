import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import adminRoutes from './routes/admin.js';
import orderRoutes from './routes/orders.js';
import { query } from './config/db.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors({
  origin: process.env.CLIENT_URL || process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads')));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', brand: 'Extasy', currency: 'NGN' }));

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/orders', orderRoutes);

// Ensure payment columns exist
async function migrate() {
  const cols = [
    ['bachs_checkout_id', 'VARCHAR(100) NULL'],
    ['bachs_payment_ref', 'VARCHAR(100) NULL'],
    ['paid_at', 'TIMESTAMP NULL'],
    ['currency', "VARCHAR(3) DEFAULT 'NGN'"],
  ];
  for (const [name, def] of cols) {
    try {
      await query(`ALTER TABLE orders ADD COLUMN ${name} ${def}`);
    } catch {
      /* already exists */
    }
  }
}
migrate().catch(console.error);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Extasy API running on http://localhost:${PORT}`);
});
