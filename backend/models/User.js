import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  phone: { type: String, required: true, unique: true, match: /^91[6-9]\d{9}$/ },
  lastLoginAt: { type: Date, default: Date.now },
}, { timestamps: true })

export default mongoose.model('User', userSchema)
