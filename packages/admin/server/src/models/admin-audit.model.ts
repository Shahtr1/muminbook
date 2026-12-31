import mongoose from 'mongoose';

const adminAuditSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, required: true },
  targetId: { type: mongoose.Schema.Types.ObjectId },
  action: { type: String, required: true },
  reason: { type: String },
  outcome: {
    type: String,
    enum: ['pending', 'succeeded', 'failed'],
    required: true,
  },
  createdAt: { type: Date, default: Date.now, required: true },
});

adminAuditSchema.index({ targetId: 1, createdAt: -1 });

export default mongoose.model('AdminAudit', adminAuditSchema);
