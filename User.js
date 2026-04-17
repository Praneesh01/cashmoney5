const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    balance: { type: Number, default: 500 },
    lastSpin: { type: Date },
    referredBy: String,
    referralCode: { type: String, unique: true }
});

module.exports = mongoose.model('User', userSchema);
