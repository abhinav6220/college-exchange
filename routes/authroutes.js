const express = require('express');
const router = express.Router();
const passport = require('passport');
const User = require('../models/user');

// GET Signup
router.get('/signup', (req, res) => {
  res.render('signup'); // no need to manually pass flash message
});

// POST Signup
router.post('/signup', async (req, res, next) => {
  const { username, password, email } = req.body;
  try {
    const user = new User({ username, email });
    const registeredUser = await User.register(user, password);

    req.login(registeredUser, (err) => {
      if (err) return next(err);
      req.flash('success', 'Welcome!');
      res.redirect('/');
    });
  } catch (e) {
    req.flash('error', e.message);
    res.redirect('/signup');
  }
});

// GET Login
router.get('/login', (req, res) => {
  res.render('login'); // again, flash messages are globally available
});

// POST Login
router.post('/login', passport.authenticate('local', {
  failureRedirect: '/login',
  failureFlash: true
}), (req, res) => {
  req.flash('success', 'Logged in successfully!');
  res.redirect('/');
});

// GET Logout
router.get('/logout', (req, res, next) => {
  req.logout(err => {
    if (err) return next(err);
    req.flash('success', 'Logged out successfully.');
    res.redirect('/');
  });
});

module.exports = router;
