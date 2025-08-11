const mongoose = require('mongoose');
const passportLocalMongoose = require('passport-local-mongoose');

const userSchema = new mongoose.Schema({
  email: String,
  username: String
});

userSchema.plugin(passportLocalMongoose); // adds hash+salted password

module.exports = mongoose.model('User', userSchema);
