import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/shared/components/ui/dialog';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { createNino, updateNino } from '../actions';
import type { Nino, CreateNinoDto } from '../types/nino.interface';

interface NinoFormProps {
  nino?: Nino | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function NinoForm({ nino, onClose, onSuccess }: NinoFormProps) {
  const queryClient = useQueryClient();
  const isEditing = !!nino;
  const submitLock = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CreateNinoDto>({
    defaultValues: {
      primerNombre: '',
      segundoNombre: '',
      primerApellido: '',
      segundoApellido: '',
      edad: undefined as any,
      sexo: 'masculino',
    },
  });

  useEffect(() => {
    if (nino) {
      reset({
        primerNombre: nino.primerNombre ?? '',
        segundoNombre: nino.segundoNombre ?? '',
        primerApellido: nino.primerApellido ?? '',
        segundoApellido: nino.segundoApellido ?? '',
        edad: nino.edad || undefined as any,
        sexo: nino.sexo || 'masculino',
      });
    } else {
      reset({
        primerNombre: '',
        segundoNombre: '',
        primerApellido: '',
        segundoApellido: '',
        edad: undefined as any,
        sexo: 'masculino',
      });
    }
  }, [nino, reset]);

  // Generar opciones de edad del 0 al 12
  const edades = Array.from({ length: 13 }, (_, i) => i);

  const createMutation = useMutation({
    mutationFn: createNino,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ninos'] });
      toast.success('Niño creado exitosamente');
      onSuccess();
    },
    onError: (error: any) => {
      const apiMessage = error?.response?.data?.message;
      const message = Array.isArray(apiMessage) ? apiMessage.join('. ') : apiMessage;
      toast.error(message || error?.message || 'Error al crear el niño');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: CreateNinoDto }) => updateNino(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ninos'] });
      toast.success('Niño actualizado exitosamente');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Error al actualizar el niño');
    },
  });

  const releaseSubmitLock = () => {
    submitLock.current = false;
    setSubmitting(false);
  };

  const onSubmit = (data: CreateNinoDto) => {
    if (submitLock.current) return;
    submitLock.current = true;
    setSubmitting(true);

    // Convertir strings vacíos a null para campos opcionales
    const processedData: CreateNinoDto = {
      ...data,
      primerNombre: data.primerNombre?.trim() || null,
      segundoNombre: data.segundoNombre?.trim() || null,
      primerApellido: data.primerApellido?.trim() || null,
      segundoApellido: data.segundoApellido?.trim() || null,
    };

    if (isEditing && nino) {
      updateMutation.mutate(
        { id: nino.id, data: processedData },
        { onSettled: releaseSubmitLock },
      );
    } else {
      createMutation.mutate(processedData, { onSettled: releaseSubmitLock });
    }
  };

  const isLoading =
    submitting || createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar Niño' : 'Agregar Niño'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="primerNombre">Primer Nombre</Label>
              <Input
                id="primerNombre"
                {...register('primerNombre')}
                placeholder="Primer nombre (opcional)"
              />
              {errors.primerNombre && (
                <p className="text-sm text-red-500 mt-1">{errors.primerNombre.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="segundoNombre">Segundo Nombre</Label>
              <Input
                id="segundoNombre"
                {...register('segundoNombre')}
                placeholder="Segundo nombre (opcional)"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="primerApellido">Primer Apellido</Label>
              <Input
                id="primerApellido"
                {...register('primerApellido')}
                placeholder="Primer apellido (opcional)"
              />
              {errors.primerApellido && (
                <p className="text-sm text-red-500 mt-1">{errors.primerApellido.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="segundoApellido">Segundo Apellido</Label>
              <Input
                id="segundoApellido"
                {...register('segundoApellido')}
                placeholder="Segundo apellido (opcional)"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="edad">Edad *</Label>
              <select
                id="edad"
                {...register('edad', { 
                  required: 'La edad es requerida',
                  valueAsNumber: true,
                  validate: (value) => {
                    if (value === undefined || value === null || isNaN(Number(value))) {
                      return 'La edad es requerida';
                    }
                    const numValue = Number(value);
                    if (numValue < 0 || numValue > 12) {
                      return 'La edad debe estar entre 0 y 12 años';
                    }
                    return true;
                  }
                })}
                className="flex h-10 w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/20 focus-visible:border-orange-500"
              >
                <option value="">Seleccione una edad</option>
                {edades.map((edad) => (
                  <option key={edad} value={edad}>
                    {edad} {edad === 1 ? 'año' : 'años'}
                  </option>
                ))}
              </select>
              {errors.edad && (
                <p className="text-sm text-red-500 mt-1">{errors.edad.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="sexo">Sexo *</Label>
              <select
                id="sexo"
                {...register('sexo', { required: 'El sexo es requerido' })}
                className="flex h-10 w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/20 focus-visible:border-orange-500"
              >
                <option value="masculino">Masculino</option>
                <option value="femenino">Femenino</option>
              </select>
              {errors.sexo && (
                <p className="text-sm text-red-500 mt-1">{errors.sexo.message}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Guardando...' : isEditing ? 'Actualizar' : 'Crear'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

