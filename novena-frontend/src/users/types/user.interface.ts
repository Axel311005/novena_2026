export type UserAppRole = 'admin' | 'apuntador';

export type UserEstadoValue = 'ACTIVO' | 'INACTIVO';

export interface CreateUserDto {
  email: string;
  password: string;
}

export interface User {
  id: string;
  email: string;
  estado: string;
  roles: string[];
  isActive?: boolean;
  blockedUntil?: string | null;
  loginAttempts?: number;
  createdAt?: string;
  updatedAt?: string;
}

