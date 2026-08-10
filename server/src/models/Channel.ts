import mongoose, { Schema, Document } from 'mongoose';

export interface IPinnedMessage {
  message: mongoose.Types.ObjectId;
  pinnedBy: mongoose.Types.ObjectId;
  pinnedAt: Date;
}

export interface IChannel extends Document {
  name: string;
  description: string;
  isDM: boolean;
  members: mongoose.Types.ObjectId[];
  createdBy: mongoose.Types.ObjectId;
  lastMessage?: {
    content: string;
    sender: mongoose.Types.ObjectId;
    timestamp: Date;
  };
  pinnedMessages: IPinnedMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const ChannelSchema = new Schema<IChannel>({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  isDM: { type: Boolean, default: false },
  members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  lastMessage: {
    content: { type: String },
    sender: { type: Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date },
  },
  createdAt: { type: Date, default: Date.now },
  pinnedMessages: [{
    message: { type: Schema.Types.ObjectId, ref: 'Message' },
    pinnedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    pinnedAt: { type: Date, default: Date.now },
  }],
  updatedAt: { type: Date, default: Date.now },
});

ChannelSchema.index({ members: 1 });
ChannelSchema.index({ updatedAt: -1 });

export const Channel = mongoose.model<IChannel>('Channel', ChannelSchema);
