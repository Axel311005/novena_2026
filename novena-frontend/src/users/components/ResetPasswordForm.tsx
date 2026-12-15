import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HiLockClosed, HiEye, HiEyeOff } from 'react-icons/hi';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/shared/components/ui/dialog';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { resetUserPassword } from '../actions';

interface ResetPasswordFormProps {
  userId: string;
  email: string;
  onClose: () => void;
}

interface ResetPasswordValues {
  password: string;
}

export function ResetPasswordForm({
  userId,
  email,
  onClose,
}: ResetPasswordFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordValues>({
    defaultValues: { password: '' },
  });

  const mutation = useMutation({
    mutationFn: (password: string) => resetUserPassword(userId, password),
    onSuccess: () => {
      toast.success('Contraseña restablecida');
      onClose();
    },
    onError: (error: unknown) => {
      const data = (error as { response?: { data?: { message?: string | string[] } } })
        ?.response?.data;
      const message = Array.isArray(data?.message)
        ? data.message.join('. ')
        : data?.message;
      toast.error(message || 'No se pudo restablecer la contraseña');
    },
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Restablecer contraseña</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-gray-600">
          Nueva contraseña para <strong>{email}</strong>. La anterior deja de funcionar.
        </p>
        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values.password))}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="reset-password">Nueva contraseña *</Label>
            <div className="relative">
              <Input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                {...register('password', {
                  required: 'La contraseña es requerida',
                  minLength: {
                    value: 6,
                    message: 'La contraseña debe tener al menos 6 caracteres',
                  },
                  maxLength: {
                    value: 50,
                    message: 'La contraseña no puede exceder 50 caracteres',
                  },
                  pattern: {
                    value: /(?:(?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/,
                    message:
                      'Debe tener al menos una mayúscula, una minúscula y un número',
                  },
                })}
                placeholder="********"
                className={`w-full pl-11 pr-11 ${
                  errors.password ? 'border-red-400 focus:border-red-400' : ''
                }`}
              />
              <HiLockClosed className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? (
                  <HiEyeOff className="w-5 h-5" />
                ) : (
                  <HiEye className="w-5 h-5" />
                )}
              </button>
            </div>
            {errors.password ? (
              <p className="mt-1.5 text-xs text-red-500 font-medium">
                {errors.password.message}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-gray-500">
                Mínimo 6 caracteres, una mayúscula, una minúscula y un número.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Guardando...' : 'Guardar contraseña'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}