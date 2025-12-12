const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
  event: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event', 
    required: true 
  },

  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },

  price: { 
    type: Number, 
    required: true, 
    min: 0 
  },

  // ticket metadata
  ticketNumber: {
    type: String
  },

  qrCode: { 
    type: String 
  },

  status: {
    type: String,
    enum: ["active", "cancelled"],
    default: "active"
  },

  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Ticket', ticketSchema);
