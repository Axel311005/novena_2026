import { userApi } from '../api/userApi';
import type { User } from '../types/user.interface';

export const getUsers = async (): Promise<User[]> => {
  return userApi.getAll();
};