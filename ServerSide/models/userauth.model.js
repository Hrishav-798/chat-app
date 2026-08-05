var mongoose = require("mongoose");

var signupSchema = new mongoose.Schema({
  _id: mongoose.Schema.Types.ObjectId,
  name: {
    type: String,
    required: true
  },
  nickName: {
    type: String,
    required: false,
    default: null
  },
  about: {
    type: String,
    required: false,
    default: "Hey there! I am using ChatApp"
  },
  mobNumber: {
    type: Number,
    required: false,
    default: null
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  }
});

var Users = mongoose.model('Users', signupSchema);
module.exports = Users;