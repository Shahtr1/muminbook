import mongoose from 'mongoose';

const accountInvitationSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    tokenHash: { type: String },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date },
    userId: { type: mongoose.Schema.Types.ObjectId },
  },
  { timestamps: true }
);

export default mongoose.model('AccountInvitation', accountInvitationSchema);
