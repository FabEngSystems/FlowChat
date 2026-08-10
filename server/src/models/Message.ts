import mongoose, { Schema, Document } from 'mongoose';

export interface IAttachment {
  url: string;
  filename: string;
  originalName: string;
  size: number;
  mimeType: string;
  type: 'image' | 'audio' | 'video' | 'document';
}

export interface IMessage extends Document {
  channel: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  content: string;
  attachments: IAttachment[];
  edited: boolean;
  replyCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const AttachmentSchema = new Schema<IAttachment>({
  url: { type: String, required: true },
  filename: { type: String, required: true },
  originalName: { type: String, required: true },
  size: { type: Number, required: true },
  mimeType: { type: String, required: true },
  type: { type: String, enum: ['image', 'audio', 'video', 'document'], required: true },
}, { _id: false });

const MessageSchema = new Schema<IMessage>({
  channel: { type: Schema.Types.ObjectId, ref: 'Channel', required: true },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, trim: true },
  attachments: { type: [AttachmentSchema], default: [] },
  edited: { type: Boolean, default: false },
  replyCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

MessageSchema.index({ channel: 1, createdAt: -1 });

export const Message = mongoose.model<IMessage>('Message', MessageSchema);
