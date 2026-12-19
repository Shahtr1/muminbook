import type { User } from '@/features/account/types';
import API from '../../lib/api/apiClient';
import { configureProductLimits } from '@muminbook/core';

export const getUser = async () => {
  const user = await API.get<User>('/user');
  configureProductLimits(user?.productLimits);
  return user;
};

export type ProfileForm = Pick<User, 'firstname' | 'lastname'> & {
  dateOfBirth: string;
  gender: string;
};
export const updateProfile = (profile: ProfileForm) =>
  API.patch<Omit<User, 'roles'>>('/user/profile', profile);
