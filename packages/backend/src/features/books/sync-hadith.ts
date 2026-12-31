import '../../config/loadEnv.js';
import mongoose from 'mongoose';
import { syncHadithLibrary } from '@muminbook/suhuf-server';

const uri = process.env.MONGO_URI;
if (!uri) throw new Error('Set MONGO_URI for HadeethEnc sync');

try {
  await mongoose.connect(uri);
  console.log(await syncHadithLibrary());
} finally {
  await mongoose.disconnect();
}
