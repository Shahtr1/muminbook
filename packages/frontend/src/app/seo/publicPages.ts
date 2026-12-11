import { muminbookMotto } from '../brand.ts';

export const siteName = 'Muminbook';
export const siteOrigin = 'https://muminbook.com';
export const signInPath = '/login';

export const publicPages = [
  {
    path: signInPath,
    title: 'Muminbook – Log in or sign up',
    description: `${muminbookMotto} Sign in to read the Quran, explore Islamic books, and organize your study notes.`,
  },
  {
    path: '/register',
    title: 'Create a Muminbook Account',
    description:
      'Create an account to read the Quran, browse Islamic books, and use the Muminbook study workspace.',
  },
  {
    path: '/password/forgot',
    title: 'Forgot Your Password? | Muminbook',
    description:
      'Request a password reset link for your Muminbook account using the email address you signed up with.',
  },
  {
    path: '/privacy-policy',
    title: 'Privacy Policy | Muminbook',
    description:
      'Read how Muminbook handles your account information, study data, and privacy choices.',
  },
  {
    path: '/terms',
    title: 'Terms of Service | Muminbook',
    description:
      'Read the terms that apply to using Muminbook, including account responsibilities and acceptable use.',
  },
] as const;

export function getPublicPage(pathname: string) {
  const path = pathname === '/' ? signInPath : pathname.replace(/\/$/, '');
  return publicPages.find((page) => page.path === path);
}
