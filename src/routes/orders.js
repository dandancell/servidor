import express from 'express';
import dayjs from 'dayjs';
import Order from '../models/Order.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Public endpoint: create an order (from your website checkout form)
router.post('/', async (req, res) => {
  try {
    const { customerName, customerPhone, items, notes } = req.body;
    if(!customerName || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Invalid order payload' });
    }
    const totalCents = items.reduce((sum, it) => sum + (Number(it.priceCents||0) * Number(it.qty||1)), 0);
    const order = await Order.create({
      customerName,
      customerPhone,
      items: items.map(i => ({
        name: i.name,
        size: i.size || null,
        qty: Number(i.qty || 1),
        priceCents: Number(i.priceCents || 0)
      })),
      notes: notes || '',
      totalCents
    });
    res.status(201).json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Admin: list orders with filters
router.get('/', requireAuth, async (req, res) => {
  const { status, from, to, q } = req.query;
  const where = {};
  if(status) where.status = status;
  if(q) where.$or = [
    { customerName: new RegExp(q, 'i') },
    { customerPhone: new RegExp(q, 'i') }
  ];
  if(from || to) {
    where.createdAt = {};
    if(from) where.createdAt.$gte = dayjs(from).startOf('day').toDate();
    if(to) where.createdAt.$lte = dayjs(to).endOf('day').toDate();
  }
  const orders = await Order.find(where).sort({ createdAt: -1 });
  res.json(orders);
});

// Admin: update status
router.patch('/:id/status', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const allowed = ['pending','preparing','ready','delivered','cancelled'];
  if(!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  const updated = await Order.findByIdAndUpdate(id, { status }, { new: true });
  if(!updated) return res.status(404).json({ error: 'Order not found' });
  res.json(updated);
});

export default router;
