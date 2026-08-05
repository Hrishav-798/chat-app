var express = require("express");
var bcrypt = require("bcrypt");
var mongoose = require("mongoose");
var jwt = require("jsonwebtoken");
var { jwtDecode } = require('jwt-decode');
var router = express.Router();
var User = require("../models/userauth.model");

const SALT_ROUNDS = 10;
const JWT_SECRET = process.env.JWT_SECRET || 'changeme_in_production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '2h';

// Protected route example
router.get('/protectedRoute', verifyToken, function (req, res) {
  var decoded = jwtDecode(req.token);
  jwt.verify(req.token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(401).json({ error: 'Token verification failed' });
    }
    res.json({
      message: 'Post created',
      user,
      decoded
    });
  });
});

// User signup
router.post('/signup', async function (req, res) {
  console.log("Inside signup route");
  try {
    var _id = new mongoose.Types.ObjectId();
    var hashedPassword = await bcrypt.hash(req.body.password, SALT_ROUNDS);
    await User.create({
      _id: _id,
      name: req.body.name,
      nickName: req.body.nickName,
      mobNumber: req.body.mobNumber,
      email: req.body.email,
      password: hashedPassword
    });
    console.log("User created");
    res.json({ msg: "User created successfully" });
  } catch (err) {
    console.error(err);
    res.status(400).json(err);
  }
});

// User signin
router.post("/signin", async function (req, res) {
  try {
    var user = await User.findOne({ email: req.body.email }).exec();
    if (!user) {
      return res.status(401).json({ failed: 'Unauthorized Access - user not found' });
    }

    var isMatch = await bcrypt.compare(req.body.password, user.password);
    if (!isMatch) {
      return res.status(401).json({ failed: 'Unauthorized Access - wrong password' });
    }

    var JWTtoken = jwt.sign(
      { email: user.email, _id: user._id },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      success: 'JWT Successfully generated',
      token: JWTtoken,
      user: user
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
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
    res.sendStatus(403);
  }
}

module.exports = router;