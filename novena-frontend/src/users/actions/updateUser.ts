import { userApi } from '../api/userApi';
import type { User, UserAppRole, UserEstadoValue } from '../types/user.interface';

export const updateUserRoles = async (
  userId: string,
  roles: UserAppRole[],
): Promise<User> => {
  return userApi.updateRoles(userId, roles);
};

export const updateUserEstado = async (
  userId: string,
  estado: UserEstadoValue,
): Promise<User> => {
  return userApi.updateEstado(userId, estado);
};

export const resetUserPassword = async (
  userId: string,
  password: string,
): Promise<void> => {
  return userApi.resetPassword(userId, password);
};