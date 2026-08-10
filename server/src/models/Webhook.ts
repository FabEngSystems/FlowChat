import mongoose, { Schema, Document } from 'mongoose';

export interface IWebhook extends Document {
  name: string;
  service: 'github' | 'jira' | 'notion' | 'custom';
  url: string;
  events: string[];
  channel: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  secret?: string;
  active: boolean;
  lastTriggered?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const WebhookSchema = new Schema<IWebhook>({
  name: { type: String, required: true, trim: true },
  service: {
    type: String,
    enum: ['github', 'jira', 'notion', 'custom'],
    required: true,
  },
  url: { type: String, default: '' },
  events: [{ type: String }],
  channel: { type: Schema.Types.ObjectId, ref: 'Channel', required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  secret: { type: String, default: '' },
  active: { type: Boolean, default: true },
  lastTriggered: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

WebhookSchema.index({ createdBy: 1 });
WebhookSchema.index({ channel: 1 });

export const Webhook = mongoose.model<IWebhook>('Webhook', WebhookSchema);
