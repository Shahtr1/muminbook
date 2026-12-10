import API from '@/lib/api/apiClient';
import type { FamilyTreeMember } from './types';

export const getFamilyTree = () => API.get<FamilyTreeMember[]>('/family-tree');
