const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  _id: { type: String }, // opcjonalne - możesz usunąć i wtedy Mongoose da ObjectId
  items: { type: Array, default: [] },
  amount: { type: Number, required: true }, // w najmniejszej jednostce (grosze)
  currency: { type: String, default: 'PLN' },
  email: { type: String, required: true },
  status: { type: String, enum: ['pending','paid','failed'], default: 'pending' },
  stripe: {
    sessionId: String,
    paymentIntentId: String,
    raw: Object
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', OrderSchema);
