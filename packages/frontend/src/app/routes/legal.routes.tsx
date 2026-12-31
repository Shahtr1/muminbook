import { Route } from 'react-router-dom';
import { Terms } from '@/features/legal/Terms';
import { Cookies } from '@/features/legal/Cookies';
import { PrivacyPolicy } from '@/features/legal/PrivacyPolicy';

export const legalRoutes = (
  <>
    <Route path="terms" element={<Terms />} />
    <Route path="cookies" element={<Cookies />} />
    <Route path="privacy-policy" element={<PrivacyPolicy />} />
  </>
);
