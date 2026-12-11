import type { User } from '@/features/account/types';
import API from '../../lib/api/apiClient';

export const getUser = () => API.get<User>('/user');

export type ProfileForm = Pick<User, 'firstname' | 'lastname'> & {
  dateOfBirth: string;
  gender: string;
};
export const updateProfile = (profile: ProfileForm) =>
  API.patch<Omit<User, 'roles'>>('/user/profile', profile);
