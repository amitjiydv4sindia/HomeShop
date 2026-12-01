import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { ORDER_STAGES, type OrderStage } from './src/types';
import {
  authenticateAdmin,
  getMaskedAdminMobile,
  isTokenValid,
  requireAdminAuth,
  revokeToken,
} from './server/auth';
import {
  addManualProduct,
  createCustomerOrder,
  deleteAdminProduct,
  getAdminSettings,
  listAdminOrders,
  listAdminProducts,
  listPublicOrders,
  listPublicProducts,
  syncBulkProducts,
  updateAdminProduct,
  updateAdminSettings,
  updateOrderStatus,
} from './server/store';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'HomeShop' });
  });

  // Public Storefront Catalog (supplier cost & source link strictly omitted)
  app.get('/api/products', (_req, res) => {
    res.json({ products: listPublicProducts() });
  });

  // Public Customer Orders (supplier cost, source link & profit strictly omitted)
  app.get('/api/orders', (_req, res) => {
    res.json({ orders: listPublicOrders() });
  });

  // Create Customer Order (server calculates pricing & profit)
  app.post('/api/orders', (req, res) => {
    const result = createCustomerOrder(req.body ?? {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ order: result.order });
  });

  // Admin Login / Session / Logout
  app.get('/api/admin/config', (_req, res) => {
    res.json({ maskedMobile: getMaskedAdminMobile() });
  });

  app.get('/api/admin/session', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    if (!isTokenValid(token)) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, maskedMobile: getMaskedAdminMobile() });
  });

  app.post('/api/admin/login', (req, res) => {
    const { mobile, password, useRegisteredMasked } = req.body ?? {};
    const auth = authenticateAdmin({ mobile, password, useRegisteredMasked });
    if (!auth.ok) {
      res.status(401).json({ error: auth.error });
      return;
    }
    res.json({
      token: auth.token,
      maskedMobile: auth.maskedMobile,
    });
  });

  app.post('/api/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    revokeToken(token);
    res.json({ ok: true });
  });

  // Protected Admin Routes
  app.get('/api/admin/products', requireAdminAuth, (_req, res) => {
    res.json({ products: listAdminProducts() });
  });

  app.post('/api/admin/products', requireAdminAuth, (req, res) => {
    const result = addManualProduct(req.body ?? {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ product: result.product });
  });

  app.post('/api/admin/products/sync', requireAdminAuth, (req, res) => {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (rows.length === 0) {
      res.status(400).json({ error: 'No product rows provided for sync.' });
      return;
    }
    const summary = syncBulkProducts(rows);
    res.json(summary);
  });

  app.patch('/api/admin/products/:id', requireAdminAuth, (req, res) => {
    const updated = updateAdminProduct(req.params.id, req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: updated });
  });

  app.delete('/api/admin/products/:id', requireAdminAuth, (req, res) => {
    const removed = deleteAdminProduct(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/orders', requireAdminAuth, (_req, res) => {
    res.json({ orders: listAdminOrders() });
  });

  app.patch('/api/admin/orders/:id/status', requireAdminAuth, (req, res) => {
    const stage = req.body?.status as OrderStage;
    if (!ORDER_STAGES.includes(stage)) {
      res.status(400).json({ error: 'Invalid order status stage.' });
      return;
    }
    const updated = updateOrderStatus(req.params.id, stage);
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order: updated });
  });

  app.get('/api/admin/settings', requireAdminAuth, (_req, res) => {
    res.json({ settings: getAdminSettings() });
  });

  app.put('/api/admin/settings', requireAdminAuth, (req, res) => {
    const settings = updateAdminSettings(req.body ?? {});
    res.json({ settings });
  });

  // Vite middleware in development; static serve in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HomeShop server running on http://localhost:${PORT}`);
  });
}

startServer();
