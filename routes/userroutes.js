const express = require('express');
const router = express.Router();
const Request = require('../models/request');
const Item = require('../models/item');
const isLoggedIn  = require('../middleware/auth'); // for protecting /dashboard

// Reserve Request Route
router.post('/request/:id', async (req, res) => {
  const itemId = req.params.id;
  const userId = req.user._id;

  try {
    const item = await Item.findById(itemId);
    if (!item) {
      req.flash('error', 'Item not found');
      return res.redirect('/');
    }

    // Check if user already requested this item
    const existing = await Request.findOne({ item: itemId, requester: userId });
    if (existing) {
      req.flash('info', 'You have already requested this item.');
      return res.redirect(`/reserve/${itemId}`);
    }

    const newRequest = new Request({
      item: itemId,
      requester: userId,
      status: 'pending', // default
      message: req.body.message || 'Interested!',
    });

    await newRequest.save();

    req.flash('success', 'Your request has been sent!');
    res.redirect(`/reserve/${itemId}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong.');
    res.redirect('/');
  }
});
// Dashboard Route


// My Requests Route
// My Requests Route
router.get('/myrequests', isLoggedIn, async (req, res) => {
  try {
    const userId = req.user._id;

    const myRequests = await Request.find({ requester: userId })
      .populate({
        path: 'item',
        populate: { path: 'uploader', select: 'username email' } // adjust fields as needed
      });

    // Optional: Filter out null items if you don't want to show them
    const filtered = myRequests.filter(r => r.item);

    res.render('myrequests', { myRequests: filtered, user: req.user });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not load your requests.');
    res.redirect('/');
  }
});

// My Posts Route
// My Posts Route
router.get('/myposts', isLoggedIn, async (req, res) => {
  try {
    const userId = req.user._id;

    const myItems = await Item.find({ uploader: userId });

    const incomingRequests = await Request.find()
      .populate({
        path: 'item',
        match: { uploader: userId },
        populate: { path: 'uploader', select: 'username email' }
      })
      .populate('requester', 'username email');

    // Keep only requests where item still exists
    const filteredIncoming = incomingRequests.filter(r => r.item);

    res.render('myposts', { myItems, incomingRequests: filteredIncoming, user: req.user });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not load your posts.');
    res.redirect('/');
  }
});


// Approve/Reject Request Routes
router.get('/requests/approve/:id', async (req, res) => {
  const request = await Request.findById(req.params.id).populate('item');
  if (!request) return res.redirect('/myposts');

  // Only item owner can approve
  if (request.item.uploader.toString() !== req.user._id.toString()) {
    req.flash('error', 'Unauthorized');
    return res.redirect('/myposts');
  }

  request.status = 'approved';
  
  
  await request.save();

  request.item.isReserved = true;
  await request.item.save();

  

  req.flash('success', 'Request approved.');
  res.redirect('/myposts');
});

router.get('/requests/reject/:id', async (req, res) => {
  const request = await Request.findById(req.params.id).populate('item');
  if (!request) return res.redirect('/myposts');

  if (request.item.uploader.toString() !== req.user._id.toString()) {
    req.flash('error', 'Unauthorized');
    return res.redirect('/myposts');
  }

  request.status = 'rejected';
  await request.save();

  req.flash('info', 'Request rejected.');
  res.redirect('/myposts');
});

// Seller trade in
router.post('/trade/:requestId/seller-tradein', async (req, res) => {
  const request = await Request.findById(req.params.requestId).populate('item');
  if (!request) return res.redirect('/myposts');

  request.sellerConfirmed = true;
  await request.save();

  // If both have confirmed, mark as completed + item traded
  if (request.sellerConfirmed && request.buyerConfirmed) {
    request.status = 'completed';
    if (request.item) {
      request.item.isTraded = true;
      await request.item.save();
    }
    await request.save();
  
   // Reject all other pending/approved requests for this item
    await Request.updateMany(
      { item: request.item._id, _id: { $ne: request._id }, status: { $nin: ['completed', 'rejected'] } },
      { status: 'rejected' }
    );}
  res.redirect('/myposts');
});

// Seller trade out
router.post('/trade/:requestId/seller-tradeout', async (req, res) => {
  await Request.findByIdAndUpdate(req.params.requestId, {
    status: 'trade_rejected_by_seller'
  });
  res.redirect('/myposts');
});

// Buyer trade in
router.post('/trade/:requestId/buyer-tradein', async (req, res) => {
  const request = await Request.findById(req.params.requestId).populate('item');
  if (!request) return res.redirect('/myrequests');

  request.buyerConfirmed = true;
  await request.save();

  // If both have confirmed, mark as completed + item traded
  if (request.sellerConfirmed && request.buyerConfirmed) {
    request.status = 'completed';
    if (request.item) {
      request.item.isTraded = true;
      await request.item.save();
    }
    await request.save();
     // Reject all other pending/approved requests for this item
    await Request.updateMany(
      { item: request.item._id, _id: { $ne: request._id }, status: { $nin: ['completed', 'rejected'] } },
      { status: 'rejected' }
    );
  }

  res.redirect('/myrequests');
});

// Buyer trade out
router.post('/trade/:requestId/buyer-tradeout', async (req, res) => {
  await Request.findByIdAndUpdate(req.params.requestId, {
    status: 'trade_rejected_by_buyer'
  });
  res.redirect('/myrequests');
});

module.exports = router;