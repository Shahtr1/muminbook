import mongoose from 'mongoose';

const accountChallengeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  purpose: { type: String, required: true },
  address: { type: String, required: true },
  sessionVersion: { type: String, default: null },
  salt: { type: String, required: true },
  digest: { type: String, required: true },
  remainingAttempts: { type: Number, required: true },
  retryAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
  consumedAt: { type: Date },
});
accountChallengeSchema.index({ userId: 1, purpose: 1 }, { unique: true });

export default mongoose.model('AccountChallenge', accountChallengeSchema);
