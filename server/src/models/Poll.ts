import mongoose, { Schema, Document } from 'mongoose';

export interface IPollOption {
  text: string;
  votes: mongoose.Types.ObjectId[];
}

export interface IPoll extends Document {
  channel: mongoose.Types.ObjectId;
  message: mongoose.Types.ObjectId;
  question: string;
  options: IPollOption[];
  createdBy: mongoose.Types.ObjectId;
  isClosed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PollOptionSchema = new Schema<IPollOption>({
  text: { type: String, required: true },
  votes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, { _id: false });

const PollSchema = new Schema<IPoll>({
  channel: { type: Schema.Types.ObjectId, ref: 'Channel', required: true },
  message: { type: Schema.Types.ObjectId, ref: 'Message', required: true },
  question: { type: String, required: true },
  options: { type: [PollOptionSchema], required: true, validate: [(val: IPollOption[]) => val.length >= 2, 'At least 2 options required'] },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  isClosed: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

PollSchema.index({ channel: 1, createdAt: -1 });

export const Poll = mongoose.model<IPoll>('Poll', PollSchema);
