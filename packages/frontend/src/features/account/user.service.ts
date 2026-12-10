import type { User } from '@/features/account/types';
import API from '../../lib/api/apiClient';

export const getUser = () => API.get<User>('/user');
