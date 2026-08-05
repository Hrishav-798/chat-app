require('dotenv').config();
var express = require("express");
var fs = require('fs');
var path = require("path");
var favicon = require("serve-favicon");
var morgan = require("morgan");
var cors = require("cors");
var userRoute = require("./routes/userauth.route");
var chat = require("./routes/chat");

var app = express();

// Database connection
const mongoose = require("mongoose");
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/ChatApplication";
mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB!!'))
  .catch((err) => console.log(err));

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(__dirname + '/public'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Ensure uploads directory exists
var uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Logging
var accessLogStream = fs.createWriteStream(path.join(__dirname, 'access.log'), { flags: 'a' });
app.use(morgan('combined', { stream: accessLogStream }));

// CORS headers for Angular frontend
// In development allow any localhost origin (Angular dev server may use different ports)
app.use((req, res, next) => {
  const origin = req.headers.origin || '';
  const allowedOrigin = process.env.CLIENT_ORIGIN ||
    (/^http:\/\/localhost(:\d+)?$/.test(origin) ? origin : 'http://localhost:4200');
  res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'PUT, GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', "Origin, X-Requested-With, Content-Type, Accept, Authorization");
  if (req.method === 'OPTIONS') { return res.sendStatus(200); }
  next();
});

var port = process.env.PORT || 3000;

// HTTP server for the REST API (port 3000)
// Note: Socket.IO runs separately in chat.js on port 4000
var server = require('http').createServer(app);

app.use("/", chat);
app.use("/api", userRoute);

server.listen(port, function () {
  console.log("REST API listening on port " + port);
});

module.exports = app;
