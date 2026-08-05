var express = require("express");
var bcrypt = require("bcrypt");
var mongoose = require("mongoose");
var jwt = require("jsonwebtoken");
var { jwtDecode } = require('jwt-decode');
var router = express.Router();
var User = require("../models/userauth.model");

const SALT_ROUNDS = 10;
const JWT_SECRET = process.env.JWT_SECRET || 'changeme_in_production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../uploads/'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: function (req, file, cb) {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed!'), false);
    }
    cb(null, true);
  }
});

// Image upload route
router.post('/upload', verifyToken, upload.single('image'), function (req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'No image file provided or invalid file type.' });
  }
  // Construct the URL to access the image
  const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  res.status(200).json({ imageUrl });
});

// Protected route example
router.get('/protectedRoute', verifyToken, function (req, res) {
  var decoded = jwtDecode(req.token);
  jwt.verify(req.token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(401).json({ message: 'Session expired. Please log in again.' });
    }
    res.json({ message: 'Authorized', user, decoded });
  });
});

// User signup — requires: name, email, password
router.post('/signup', async function (req, res) {
  console.log("Inside signup route");
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters.' });
  }

  try {
    var _id = new mongoose.Types.ObjectId();
    var hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    await User.create({
      _id,
      name,
      nickName: name,       // default nickname to display name
      mobNumber: null,
      email,
      password: hashedPassword
    });
    console.log("User created:", email);
    res.status(201).json({ message: "Account created successfully." });
  } catch (err) {
    console.error(err);
    // Duplicate key error (email already exists)
    if (err.code === 11000) {
      return res.status(409).json({ message: 'An account with that email already exists.' });
    }
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

// User signin
router.post("/signin", async function (req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    var user = await User.findOne({ email }).exec();
    if (!user) {
      return res.status(404).json({ message: "No account found with that email." });
    }

    var isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Incorrect password. Please try again." });
    }

    var JWTtoken = jwt.sign(
      { email: user.email, _id: user._id, name: user.name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      message: 'Signed in successfully.',
      token: JWTtoken,
      user: { _id: user._id, name: user.name, email: user.email }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

// Token verification middleware
// Format: Authorization: Bearer <access_token>
function verifyToken(req, res, next) {
  const bearerHeader = req.headers['authorization'];
  if (typeof bearerHeader !== 'undefined') {
    const bearer = bearerHeader.split(' ');
    const bearerToken = bearer[1];
    req.token = bearerToken;
    next();
  } else {
    res.status(403).json({ message: 'Access denied. No token provided.' });
  }
}
// Get current user profile
router.get('/profile', verifyToken, async function (req, res) {
  try {
    var decoded = jwtDecode(req.token);
    var user = await User.findById(decoded._id).select('-password').exec();
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    res.status(200).json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error fetching profile.' });
  }
});

// Update user profile
router.put('/profile', verifyToken, async function (req, res) {
  try {
    var decoded = jwtDecode(req.token);
    const { name, about } = req.body;
    
    if (!name || name.trim() === '') {
      return res.status(400).json({ message: 'Name cannot be empty.' });
    }

    var updatedUser = await User.findByIdAndUpdate(
      decoded._id,
      { $set: { name: name.trim(), about: (about || '').trim() } },
      { new: true }
    ).select('-password').exec();
    
    if (!updatedUser) {
      return res.status(404).json({ message: "User not found." });
    }
    
    res.status(200).json({ message: 'Profile updated successfully.', user: updatedUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error updating profile.' });
  }
});

module.exports = router;