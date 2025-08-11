require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const session = require('express-session');
const flash = require('connect-flash');
const passport = require('passport');
const LocalStrategy = require('passport-local');
const User = require('./models/user'); // user model (you need to create it)
const itemRoutes = require('./routes/itemroutes');
const authRoutes = require('./routes/authroutes');
const userRoutes = require('./routes/userroutes'); // user routes for dashboard, requests
const chatRoutes = require('./routes/chatroutes');

const app = express();


const http = require('http');
const { Server } = require('socket.io');
const Message = require('./models/message');

const server = http.createServer(app);
const io = new Server(server);


app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public"));
app.set("view engine", "ejs");

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

// Session Config
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false
}));

// Flash Messages
app.use(flash());

// Passport Config
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate())); // Adds login strategy
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Set global variables for every EJS view
// middleware to pass flash messages to all views
app.use((req, res, next) => {
  res.locals.success = req.flash('success') || '';
  res.locals.error = req.flash('error') || '';
  res.locals.message = req.flash('info') || ''; // <- THIS LINE IS MISSING IN YOUR CASE
  res.locals.currentUser = req.user || null;
  next();
});

// Routes
app.use('/', itemRoutes);
app.use('/', authRoutes); // auth: login, signup, logout
app.use('/', userRoutes);
app.use('/chat', chatRoutes);


//chat
io.on('connection', (socket) => {
  console.log('New client connected');

  socket.on('joinRoom', (roomId) => {
    socket.join(roomId);
    console.log(`User joined room: ${roomId}`);
  });

  socket.on('sendMessage', async (msgData) => {
    const { item, sender, receiver, text, roomId } = msgData;

    // Save to DB
    const newMsg = new Message({
      item,
      sender,
      receiver,
      text
    });
    await newMsg.save();

    // Broadcast to others in the room
    socket.to(roomId).emit('message', {
      ...msgData,
      senderName: msgData.senderName || "User"
    });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});


const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server started on port ${PORT}`));
