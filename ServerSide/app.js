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

// Logging
var accessLogStream = fs.createWriteStream(path.join(__dirname, 'access.log'), { flags: 'a' });
app.use(morgan('combined', { stream: accessLogStream }));

// CORS headers for Angular frontend
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", process.env.CLIENT_ORIGIN || "http://localhost:4200");
  res.setHeader('Access-Control-Allow-Methods', 'PUT, GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', "Origin, X-Requested-With, Content-Type, Accept, Authorization");
  next();
});

var port = process.env.PORT || 3000;
var socketPort = process.env.SOCKET_PORT || 4000;
var server = require('http').createServer(app);

// Socket.IO v4 — attach to same HTTP server (port 3000)
// Note: chat.js creates its own Socket.IO server on port 4000 for group chat
var io = require('socket.io')(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use("/", chat);
app.use("/api", userRoute);

server.listen(port, function () {
  console.log("You are listening to port " + port);
});

module.exports = app;
