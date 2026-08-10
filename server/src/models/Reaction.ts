import mongoose, { Schema, Document } from 'mongoose';

export interface IReaction extends Document {
  message: mongoose.Types.ObjectId;
  channel: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  emoji: string;
  createdAt: Date;
}

const ReactionSchema = new Schema<IReaction>({
  message: { type: Schema.Types.ObjectId, ref: 'Message', required: true },
  channel: { type: Schema.Types.ObjectId, ref: 'Channel', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  emoji: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

// Ensure one reaction per user per emoji per message
ReactionSchema.index({ message: 1, user: 1, emoji: 1 }, { unique: true });
ReactionSchema.index({ message: 1, emoji: 1 });

export const Reaction = mongoose.model<IReaction>('Reaction', ReactionSchema);
