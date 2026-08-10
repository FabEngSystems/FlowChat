import mongoose, { Schema, Document } from 'mongoose';

export interface IBotTrigger {
  type: 'keyword' | 'command' | 'regex' | 'event';
  pattern: string;
}

export interface IAutoResponse {
  type: 'text' | 'reaction' | 'webhook';
  content: string;
}

export interface IBot extends Document {
  name: string;
  avatar?: string;
  description: string;
  triggers: IBotTrigger[];
  responses: IAutoResponse[];
  channel?: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  active: boolean;
  cooldown: number; // seconds between triggers
  lastTriggered?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const BotTriggerSchema = new Schema<IBotTrigger>({
  type: { type: String, enum: ['keyword', 'command', 'regex', 'event'], required: true },
  pattern: { type: String, required: true },
}, { _id: false });

const AutoResponseSchema = new Schema<IAutoResponse>({
  type: { type: String, enum: ['text', 'reaction', 'webhook'], required: true },
  content: { type: String, required: true },
}, { _id: false });

const BotSchema = new Schema<IBot>({
  name: { type: String, required: true, trim: true },
  avatar: { type: String, default: '' },
  description: { type: String, default: '' },
  triggers: [BotTriggerSchema],
  responses: [AutoResponseSchema],
  channel: { type: Schema.Types.ObjectId, ref: 'Channel' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  active: { type: Boolean, default: true },
  cooldown: { type: Number, default: 5 },
  lastTriggered: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

BotSchema.index({ createdBy: 1 });
BotSchema.index({ active: 1 });

export const Bot = mongoose.model<IBot>('Bot', BotSchema);
