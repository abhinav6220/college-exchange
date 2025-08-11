// routes/chatroutes.js
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Message = require('../models/message');
const Item = require('../models/item');
const isLoggedIn = require('../middleware/auth');
const Request = require('../models/request'); // Adjust path if needed


// Helper to validate ObjectId
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// GET chat page (loads history)
router.get('/:itemId/:otherUserId', isLoggedIn, async (req, res) => {
  try {
    const { itemId, otherUserId } = req.params;
    const userId = req.user._id;

    if (!isValidObjectId(itemId) || !isValidObjectId(otherUserId)) {
      return res.status(400).send("Invalid item or user ID.");
    }

    const item = await Item.findById(itemId);
    if (!item) return res.status(404).send("Item not found.");

    // 🟢 1. Find the related request
    const request = await Request.findOne({
      item: itemId,
      $or: [
        { buyer: userId, seller: otherUserId },
        { buyer: otherUserId, seller: userId }
      ]
    });

    // 🟢 2. Clear the notification flag for the current user
    if (request) {
      const isSeller = String(request.seller) === String(userId);
      if (isSeller) {
        request.hasNewChatForSeller = false;
      } else {
        request.hasNewChatForBuyer = false;
      }
      await request.save();
    }

    // 🟢 3. Load chat messages
    const messages = await Message.find({
      item: itemId,
      $or: [
        { sender: userId, receiver: otherUserId },
        { sender: otherUserId, receiver: userId }
      ]
    })
      .sort({ createdAt: 1 })
      .populate('sender', 'username');

    const formatted = messages.map(m => ({
      text: m.text,
      sender: m.sender._id.toString(),
      senderName: m.sender.username
    }));

    res.render('chat', {
      messages: formatted,
      userId: userId.toString(),
      otherUserId,
      itemId,
      item
    });

  } catch (err) {
    console.error(err);
    res.status(500).send("Server error.");
  }
});


module.exports = router;
