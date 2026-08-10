import mongoose, { Schema, Document } from 'mongoose';

export interface IReply extends Document {
  thread: mongoose.Types.ObjectId;
  channel: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReplySchema = new Schema<IReply>({
  thread: { type: Schema.Types.ObjectId, ref: 'Thread', required: true },
  channel: { type: Schema.Types.ObjectId, ref: 'Channel', required: true },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, trim: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

ReplySchema.index({ thread: 1, createdAt: 1 });

export const Reply = mongoose.model<IReply>('Reply', ReplySchema);
