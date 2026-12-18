import mongoose from 'mongoose';
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, unique: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'responder'], default: 'responder' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export const User = mongoose.model('User', userSchema);
