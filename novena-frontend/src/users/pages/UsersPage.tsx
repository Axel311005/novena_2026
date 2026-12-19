import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FaPlus, FaUsers, FaSpinner, FaKey } from 'react-icons/fa';
import { toast } from 'sonner';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import { UserForm } from '../components/UserForm';
import { ResetPasswordForm } from '../components/ResetPasswordForm';
import { getUsers, updateUserEstado, updateUserRoles } from '../actions';
import type { User, UserAppRole, UserEstadoValue } from '../types/user.interface';
import { useAuthStore } from '@/auth/store/auth.store';

function resolveRole(roles: string[] | undefined): UserAppRole {
  if (roles?.includes('admin')) return 'admin';
  return 'apuntador';
}

function resolveEstadoSelect(estado: string): UserEstadoValue {
  return estado?.toUpperCase() === 'INACTIVO' ? 'INACTIVO' : 'ACTIVO';
}

function estadoHint(estado: string) {
  const normalized = estado?.toUpperCase();
  if (normalized === 'BLOQUEADO') {
    return (
      <span className="block text-[10px] text-red-500 mt-1">
        Bloqueado por intentos fallidos — al poner Activo se desbloquea
      </span>
    );
  }
  return null;
}

export default function UsersPage() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [passwordUser, setPasswordUser] = useState<User | null>(null);
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((s) => s.user?.id);

  const {
    data: users = [],
    isLoading,
    isError,
    error,
    isFetching,
  } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: getUsers,
  });

  const rolesMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: UserAppRole }) =>
      updateUserRoles(userId, [role]),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Rol actualizado');
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'No se pudo actualizar el rol';
      toast.error(typeof msg === 'string' ? msg : 'No se pudo actualizar el rol');
    },
  });

  const estadoMutation = useMutation({
    mutationFn: ({
      userId,
      estado,
    }: {
      userId: string;
      estado: UserEstadoValue;
    }) => updateUserEstado(userId, estado),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Estado actualizado');
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'No se pudo actualizar el estado';
      toast.error(
        typeof msg === 'string' ? msg : 'No se pudo actualizar el estado',
      );
    },
  });

  const handleCloseForm = () => {
    setIsFormOpen(false);
  };

  const handleUserCreated = () => {
    queryClient.invalidateQueries({ queryKey: ['users'] });
    handleCloseForm();
  };

  const isUpdating =
    rolesMutation.isPending || estadoMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Gestión de Usuarios
          </h1>
          <p className="text-gray-600 mt-1">
            Administra roles y estado de las cuentas (solo administradores)
          </p>
        </div>
        <Button
          onClick={() => setIsFormOpen(true)}
          className="bg-orange-500 hover:bg-orange-600 text-white self-start shrink-0"
        >
          <FaPlus className="w-5 h-5 mr-2" />
          Crear Usuario
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-2 space-y-0 pb-2 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <FaUsers className="w-5 h-5 text-orange-500" />
            Usuarios registrados
            {isFetching && !isLoading ? (
              <FaSpinner className="w-4 h-4 text-orange-400 animate-spin" />
            ) : null}
          </CardTitle>
          <span className="text-sm text-gray-500">
            {users.length} {users.length === 1 ? 'usuario' : 'usuarios'}
          </span>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-500 gap-3">
              <FaSpinner className="w-8 h-8 text-orange-500 animate-spin" />
              <p className="text-sm font-medium">Cargando usuarios...</p>
            </div>
          ) : isError ? (
            <div className="py-12 text-center">
              <p className="text-red-600 font-medium mb-2">
                No se pudo cargar la lista de usuarios
              </p>
              <p className="text-sm text-gray-500 max-w-md mx-auto">
                {(error as Error)?.message ||
                  'Verifica que el backend esté en ejecución y que tengas rol de administrador.'}
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() =>
                  queryClient.invalidateQueries({ queryKey: ['users'] })
                }
              >
                Reintentar
              </Button>
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                <FaUsers className="w-10 h-10 text-gray-400" />
              </div>
              <p className="text-gray-700 font-medium">No hay usuarios en el sistema</p>
              <p className="text-sm text-gray-500 mt-1 mb-4">
                Crea el primer usuario con el botón &quot;Crear Usuario&quot;.
              </p>
            </div>
          ) : (
            <>
            <div className="md:hidden space-y-3">
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                const role = resolveRole(user.roles);
                const estadoValue = resolveEstadoSelect(user.estado);
                const rowBusy =
                  isUpdating &&
                  (rolesMutation.variables?.userId === user.id ||
                    estadoMutation.variables?.userId === user.id);

                return (
                  <article
                    key={user.id}
                    className="rounded-xl border border-gray-200 p-4 space-y-3"
                  >
                    <UserEmailCell user={user} isSelf={isSelf} />
                    <div className="grid grid-cols-1 gap-3">
                      <label className="space-y-1">
                        <span className="text-xs font-medium text-gray-500">Rol</span>
                        <RoleSelect
                          role={role}
                          disabled={rowBusy}
                          isSelf={isSelf}
                          onChange={(value) =>
                            rolesMutation.mutate({ userId: user.id, role: value })
                          }
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-xs font-medium text-gray-500">Estado</span>
                        <EstadoSelect
                          estado={user.estado}
                          value={estadoValue}
                          disabled={rowBusy || isSelf}
                          isSelf={isSelf}
                          onChange={(value) =>
                            estadoMutation.mutate({ userId: user.id, estado: value })
                          }
                        />
                      </label>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-9 text-xs w-full"
                      onClick={() => setPasswordUser(user)}
                    >
                      <FaKey className="w-3.5 h-3.5 mr-1.5" />
                      Restablecer
                    </Button>
                  </article>
                );
              })}
            </div>
            <div className="hidden md:block rounded-xl border border-gray-200 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/80">
                    <TableHead>Correo</TableHead>
                    <TableHead className="w-[160px]">Rol</TableHead>
                    <TableHead className="w-[160px]">Estado</TableHead>
                    <TableHead className="w-[140px]">Contraseña</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => {
                    const isSelf = user.id === currentUserId;
                    const role = resolveRole(user.roles);
                    const estadoValue = resolveEstadoSelect(user.estado);
                    const rowBusy =
                      isUpdating &&
                      (rolesMutation.variables?.userId === user.id ||
                        estadoMutation.variables?.userId === user.id);

                    return (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium text-gray-900">
                          <UserEmailCell user={user} isSelf={isSelf} />
                        </TableCell>
                        <TableCell>
                          <RoleSelect
                            role={role}
                            disabled={rowBusy}
                            isSelf={isSelf}
                            onChange={(value) =>
                              rolesMutation.mutate({ userId: user.id, role: value })
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <EstadoSelect
                            estado={user.estado}
                            value={estadoValue}
                            disabled={rowBusy || isSelf}
                            isSelf={isSelf}
                            onChange={(value) =>
                              estadoMutation.mutate({ userId: user.id, estado: value })
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            variant="outline"
                            className="h-9 text-xs"
                            onClick={() => setPasswordUser(user)}
                          >
                            <FaKey className="w-3.5 h-3.5 mr-1.5" />
                            Restablecer
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            </>
          )}
        </CardContent>
      </Card>

      {isFormOpen && (
        <UserForm onClose={handleCloseForm} onSuccess={handleUserCreated} />
      )}
      {passwordUser ? (
        <ResetPasswordForm
          userId={passwordUser.id}
          email={passwordUser.email}
          onClose={() => setPasswordUser(null)}
        />
      ) : null}
    </div>
  );
}

function RoleSelect({
  role,
  disabled,
  isSelf,
  onChange,
}: {
  role: UserAppRole;
  disabled: boolean;
  isSelf: boolean;
  onChange: (value: UserAppRole) => void;
}) {
  return (
    <Select
      value={role}
      disabled={disabled}
      onValueChange={(value: UserAppRole) => {
        if (value === role) return;
        onChange(value);
      }}
    >
      <SelectTrigger
        className="h-9 text-xs w-full min-w-[130px]"
        title={isSelf ? 'Puede cambiar su rol si hay otro admin activo' : undefined}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="admin">Administrador</SelectItem>
        <SelectItem value="apuntador">Apuntador</SelectItem>
      </SelectContent>
    </Select>
  );
}

function EstadoSelect({
  estado,
  value,
  disabled,
  isSelf,
  onChange,
}: {
  estado: string;
  value: UserEstadoValue;
  disabled: boolean;
  isSelf: boolean;
  onChange: (value: UserEstadoValue) => void;
}) {
  return (
    <>
      <Select
        value={value}
        disabled={disabled}
        onValueChange={(next: UserEstadoValue) => {
          if (next === value) return;
          onChange(next);
        }}
      >
        <SelectTrigger
          className="h-9 text-xs w-full min-w-[130px]"
          title={isSelf ? 'No puede desactivar su propia cuenta' : undefined}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ACTIVO">Activo</SelectItem>
          <SelectItem value="INACTIVO">Inactivo</SelectItem>
        </SelectContent>
      </Select>
      {estadoHint(estado)}
    </>
  );
}

function UserEmailCell({
  user,
  isSelf,
}: {
  user: User;
  isSelf: boolean;
}) {
  return (
    <span className="inline-flex flex-col">
      <span>{user.email}</span>
      {isSelf ? (
        <span className="text-[10px] font-semibold text-orange-600">Tú</span>
      ) : null}
    </span>
  );
}