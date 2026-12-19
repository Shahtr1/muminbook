import mongoose from 'mongoose';
import { defaultProductLimits, productLimitRanges } from '@muminbook/core';

const limits = Object.fromEntries(
  Object.entries(defaultProductLimits).map(([key, value]) => {
    const [min, max] =
      productLimitRanges[key as keyof typeof defaultProductLimits];
    return [key, { type: Number, required: true, default: value, min, max }];
  })
);

const productConfigSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  limits: { type: new mongoose.Schema(limits, { _id: false }), required: true },
  revision: { type: Number, default: 0, required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId },
  updatedAt: { type: Date },
});

export default mongoose.model('ProductConfig', productConfigSchema);
