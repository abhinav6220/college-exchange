const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema({
  item: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: true
  },
  requester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
  type: String,
  enum: [
    'pending',
    'approved',
    'rejected',
    'expired',
    'completed',
    'trade_rejected_by_seller',
    'trade_rejected_by_buyer'
  ],
  default: 'pending'
},

  message: {
    type: String // optional: user's message while requesting
  },
  requestedAt: {
    type: Date,
    default: Date.now
  },
  sellerConfirmed: { type: Boolean, default: false },
  buyerConfirmed: { type: Boolean, default: false },
  hasNewChatForSeller: { type: Boolean, default: true },
  hasNewChatForBuyer: { type: Boolean, default: false }


});

module.exports = mongoose.model('Request', requestSchema);
