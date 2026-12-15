import { novenaApi } from '@/shared/api/novenaApi';
import type {
  CreateUserDto,
  User,
  UserAppRole,
  UserEstadoValue,
} from '../types/user.interface';

export const userApi = {
  getAll: async (): Promise<User[]> => {
    const { data } = await novenaApi.get<User[]>('/auth/users');
    return data;
  },

  create: async (user: CreateUserDto): Promise<User> => {
    const { data } = await novenaApi.post<User>('/auth/register', user);
    return data;
  },

  updateRoles: async (userId: string, roles: UserAppRole[]): Promise<User> => {
    const { data } = await novenaApi.patch<User>(
      `/auth/users/${userId}/roles`,
      { roles },
    );
    return data;
  },

  updateEstado: async (
    userId: string,
    estado: UserEstadoValue,
  ): Promise<User> => {
    const { data } = await novenaApi.patch<User>(
      `/auth/users/${userId}/estado`,
      { estado },
    );
    return data;
  },

  resetPassword: async (userId: string, password: string): Promise<void> => {
    await novenaApi.patch(`/auth/users/${userId}/password`, { password });
  },
};

