import { Resend } from 'resend';
import { getEnv, NODE_ENV } from '../constants/env.js';

const resend =
  NODE_ENV === 'development' ? undefined : new Resend(getEnv('RESEND_API_KEY'));

export default resend;
