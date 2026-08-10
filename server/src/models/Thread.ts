import mongoose, { Schema, Document } from 'mongoose';

export interface IThread extends Document {
  channel: mongoose.Types.ObjectId;
  parentMessage: mongoose.Types.ObjectId;
  replyCount: number;
  lastReplyAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ThreadSchema = new Schema<IThread>({
  channel: { type: Schema.Types.ObjectId, ref: 'Channel', required: true },
  parentMessage: { type: Schema.Types.ObjectId, ref: 'Message', required: true, unique: true },
  replyCount: { type: Number, default: 0 },
  lastReplyAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

ThreadSchema.index({ channel: 1, lastReplyAt: -1 });

export const Thread = mongoose.model<IThread>('Thread', ThreadSchema);
