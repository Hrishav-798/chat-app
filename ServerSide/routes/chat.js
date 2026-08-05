var express = require('express');
var router = express.Router();
var app = express();
var server = require('http').createServer(app);

// Socket.IO v4: use cors option instead of removed io.origins()
var io = require('socket.io')(server, {
  cors: {
    origin: /^http:\/\/localhost(:\d+)?$/,
    methods: ["GET", "POST"],
    credentials: true
  }
});

server.listen(4000, function () {
  console.log("Socket.IO server listening on port 4000");
});

var users = 0;

io.on('connection', function (socket) {
  console.log("User connected:", socket.id);

  socket.on('disconnect', function () {
    console.log("User disconnected:", socket.id);
  });

  // Join room
  socket.on('join', function (data) {
    users += 1;
    console.log("Total users:", users);
    io.sockets.emit('usercount', { count: users + ' person joined ' });

    socket.join(data.room);
    console.log(data.user + ' joined the room: ' + data.room);
    socket.broadcast.to(data.room).emit('new user joined', {
      user: data.user,
      message: "has joined this room "
    });
  });

  // Leave room
  socket.on('leave', function (data) {
    users--;
    io.sockets.emit('usercount', { count: '' + users });
    console.log("Total users:", users);
    console.log(data.user + " has left the room " + data.room);
    socket.broadcast.to(data.room).emit('left room', {
      user: data.user,
      message: "has left the room "
    });
    socket.leave(data.room);
  });

  // Send message
  socket.on('message', function (data) {
    socket.broadcast.to(data.room).emit('new message', { 
      user: data.user, 
      message: data.message,
      imageUrl: data.imageUrl
    });
  });

  // Typing indicator
  // Payload: { user: string, room: string, isTyping: boolean }
  // Broadcasts 'user typing' to all others in the room (not the sender)
  socket.on('typing', function (data) {
    socket.broadcast.to(data.room).emit('user typing', {
      user: data.user,
      isTyping: data.isTyping
    });
  });
});

module.exports = router;