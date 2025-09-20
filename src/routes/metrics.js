import express from 'express';
import dayjs from 'dayjs';
import Order from '../models/Order.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Admin: daily sales metrics
router.get('/daily-sales', requireAuth, async (req, res) => {
  const date = req.query.date ? dayjs(req.query.date) : dayjs();
  const start = date.startOf('day').toDate();
  const end = date.endOf('day').toDate();

  const orders = await Order.find({ createdAt: { $gte: start, $lte: end }, status: { $ne: 'cancelled' } });
  const totalCents = orders.reduce((sum, o) => sum + (o.totalCents || 0), 0);
  res.json({
    date: date.format('YYYY-MM-DD'),
    ordersCount: orders.length,
    totalCents,
    totalBRL: (totalCents/100).toFixed(2)
  });
});

export default router;
