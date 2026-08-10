import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  email: string;
  password: string;
  name: string;
  bio: string;
  avatar?: string;
  banner?: string;
  friends: mongoose.Types.ObjectId[];
  status: 'online' | 'offline' | 'away';
  lastSeen: Date;
  createdAt: Date;
  twoFactorSecret?: string;
  twoFactorEnabled: boolean;
}

const UserSchema = new Schema<IUser>({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  name: { type: String, required: true, trim: true },
  bio: { type: String, default: '', maxlength: 200 },
  avatar: { type: String, default: '' },
  banner: { type: String, default: '' },
  friends: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  status: { type: String, enum: ['online', 'offline', 'away'], default: 'offline' },
  lastSeen: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
  twoFactorSecret: { type: String, default: '' },
  twoFactorEnabled: { type: Boolean, default: false },
});

UserSchema.index({ email: 1 });

export const User = mongoose.model<IUser>('User', UserSchema);
