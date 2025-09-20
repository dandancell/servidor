import mongoose from 'mongoose';

/**
 * Order represents a customer's order from the public site.
 * This is intentionally simple and can be expanded as needed.
 */
const OrderSchema = new mongoose.Schema({
  customerName: { type: String, required: true },
  customerPhone: { type: String, required: false }, // optional
  items: [{
    name: String,
    size: String,    // e.g., "500 ml", "1000 ml", "Serve 1 pessoa"
    qty: Number,
    priceCents: Number
  }],
  notes: String,
  totalCents: { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending','preparing','ready','delivered','cancelled'],
    default: 'pending'
  },
  source: { type: String, default: 'website' }
}, { timestamps: true });

export default mongoose.model('Order', OrderSchema);
