const express = require('express');
const router = express.Router();
const Item = require('../models/item');
const isLoggedIn = require('../middleware/auth');
const multer = require('multer');
const { storage } = require('../cloudinary'); // Fixed relative path
const upload = multer({ storage });

// Home
router.get('/', (req, res) => res.render('home'));

// Post Item Form
router.get('/post', (req, res) => res.render('post'));

// Post Item Handler with Image Upload
router.post('/post', isLoggedIn, upload.single('image'), async (req, res) => {
  try {
    const { name, description, category, price } = req.body;
    const imageUrl = req.file.path;
    

    const newItem = new Item({
      name,
      description,
      category,
      price: category === 'market' ? price : 0,
      imageUrl,
      uploader: req.user._id // ✅ ADD THIS
    });

    await newItem.save();
    req.flash('success', 'Item posted successfully!');
    res.redirect('/');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to post item.');
    res.redirect('/post');
  }
});


// Market Listings
router.get('/market', async (req, res) => {
  const items = await Item.find({ category: 'market' });
  res.render('market', { items });
});

// Giveaway Listings
router.get('/giveaways', async (req, res) => {
  const items = await Item.find({ category: 'giveaway' });
  res.render('giveaways', { items });
});

router.get('/reserve/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const item = await Item.findById(id);
    if (!item) {
      return res.status(404).send("Item not found");
    }
    res.render('reserve', { item }); // ✅ Pass item to EJS
  } catch (err) {
    console.error(err);
    res.status(500).send("Something went wrong");
  }
});


module.exports = router;
