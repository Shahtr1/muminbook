import { Route } from 'react-router-dom';
import { Forbidden } from '@muminbook/admin';
import { DeactivatedAccountPage } from '@/features/account/DeactivatedAccountPage';
import Login from '@/features/auth/pages/Login';
import Register from '@/features/auth/pages/Register';
import VerifyEmail from '@/features/auth/pages/VerifyEmail';
import ForgotPassword from '@/features/auth/pages/ForgotPassword';
import { ResetPassword } from '@/features/auth/pages/ResetPassword';
import { RecoverEmailPage } from '@/features/auth/pages/RecoverEmailPage';
import ReverifyEmail from '@/features/auth/pages/ReverifyEmail';

export const authRoutes = (
  <>
    <Route path="login" element={<Login />}></Route>
    <Route path="account/deactivated" element={<DeactivatedAccountPage />} />
    <Route path="register" element={<Register />}></Route>
    <Route path="forbidden" element={<Forbidden />}></Route>
    <Route path="email/verify/:code" element={<VerifyEmail />}></Route>
    <Route path="email/reverify" element={<ReverifyEmail />}></Route>
    <Route path="password/forgot" element={<ForgotPassword />}></Route>
    <Route path="password/reset" element={<ResetPassword />}></Route>
    <Route path="email/recovery" element={<RecoverEmailPage />} />
  </>
);
