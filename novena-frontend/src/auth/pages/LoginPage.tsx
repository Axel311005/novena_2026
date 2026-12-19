import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { HiMail, HiLockClosed, HiEye, HiEyeOff } from 'react-icons/hi';
import { toast } from 'sonner';
import { loginAction } from '../actions/login.action';
import { useAuthStore } from '../store/auth.store';
import { checkAuthAction } from '../actions/check-status';
import { hasAdminPanelAccess } from '@/shared/api/interceptors';
import { Footer } from '@/shared/components/Footer';

interface LoginFormData {
  email: string;
  password: string;
}

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser, isAuthenticated } = useAuthStore();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    defaultValues: {
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      if (token && !isAuthenticated) {
        try {
          const userData = await checkAuthAction();
          setUser(userData);
        } catch {
          localStorage.removeItem('token');
        }
      }
    };
    checkAuth();
  }, [isAuthenticated, setUser]);

  useEffect(() => {
    if (isAuthenticated) {
      const { user } = useAuthStore.getState();
      if (user) {
        const from = (location.state as any)?.from?.pathname;
        if (hasAdminPanelAccess(user.roles)) {
          navigate(from || '/admin', { replace: true });
        } else {
          navigate('/', { replace: true });
        }
      }
    }
  }, [isAuthenticated, navigate, location]);

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);

    try {
      const userData = await loginAction({
        email: data.email,
        password: data.password,
      });

      if (userData.token) {
        localStorage.setItem('token', userData.token);
      }

      setUser(userData);

      const tieneAccesoPanel = hasAdminPanelAccess(userData.roles);

      toast.success('¡Bienvenido de nuevo!');

      await new Promise((resolve) => setTimeout(resolve, 100));

      const from = (location.state as any)?.from?.pathname;

      if (tieneAccesoPanel) {
        navigate(from || '/admin', { replace: true });
      } else {
        navigate(from || '/', { replace: true });
      }
    } catch (error: any) {
      let errorMessage = 'Error al iniciar sesión. Verifica tus credenciales.';

      if (error?.response?.data) {
        const errorData = error.response.data;

        if (Array.isArray(errorData.message)) {
          errorMessage = errorData.message.join('. ');
        } else if (typeof errorData.message === 'string') {
          errorMessage = errorData.message;
        } else if (errorData.error) {
          errorMessage = errorData.error;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-hidden flex flex-col">
      {/* Estrellas decorativas de fondo */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-2 h-2 bg-orange-500 rounded-full opacity-60 animate-pulse" />
        <div className="absolute top-40 right-32 w-1.5 h-1.5 bg-teal-400 rounded-full opacity-50 animate-pulse delay-300" />
        <div className="absolute bottom-32 left-1/4 w-2 h-2 bg-pink-400 rounded-full opacity-40 animate-pulse delay-700" />
        <div className="absolute bottom-20 right-20 w-1.5 h-1.5 bg-orange-500 rounded-full opacity-60 animate-pulse delay-1000" />
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md"
        >
          {/* Panel central */}
          <div className="bg-slate-800/90 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-8 shadow-2xl">
            {/* Logo e ícono */}
            <div className="text-center mb-6">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="flex items-center justify-center mb-4"
              >
                <div className="flex flex-wrap items-center justify-center gap-4">
                  <div className="h-16 w-[200px] overflow-hidden flex items-center justify-center">
                    <img
                      src="/SMA.png"
                      alt="Parroquia Santa María de los Ángeles"
                      className="h-[280px] w-auto max-w-none"
                    />
                  </div>
                  <img
                    src="/logo-pastoral-comunicacion.png"
                    alt="Pastoral de Comunicación"
                    className="h-20 w-20 object-contain"
                  />
                </div>
              </motion.div>
              <p className="text-xl font-semibold text-white leading-tight">
                Parroquia Santa María
              </p>
              <p className="text-base text-slate-200 leading-tight mb-3">
                de los Ángeles
              </p>
              <h1 className="text-base font-medium text-slate-200 mb-1">
                Novena del Niño Dios
              </h1>
              <p className="text-slate-300 text-sm">
                Inicia sesión para continuar
              </p>
            </div>

            {/* Formulario */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  Correo electrónico
                </label>
                <div className="relative">
                  <input
                    type="email"
                    autoComplete="username"
                    {...register('email', {
                      required: 'El correo electrónico es requerido',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Correo electrónico inválido',
                      },
                    })}
                    placeholder="correo@ejemplo.com"
                    className={`w-full px-4 py-3 pl-11 bg-slate-700/50 border rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all ${
                      errors.email
                        ? 'border-red-400 focus:border-red-400'
                        : 'border-slate-600 focus:border-orange-500'
                    }`}
                  />
                  <HiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                </div>
                {errors.email && (
                  <p className="mt-1.5 text-xs text-red-400 font-medium">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Contraseña */}
              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  Contraseña
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    {...register('password', {
                      required: 'La contraseña es requerida',
                      minLength: {
                        value: 4,
                        message:
                          'La contraseña debe tener al menos 4 caracteres',
                      },
                    })}
                    placeholder="********"
                    className={`w-full px-4 py-3 pl-11 pr-11 bg-slate-700/50 border rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all ${
                      errors.password
                        ? 'border-red-400 focus:border-red-400'
                        : 'border-slate-600 focus:border-orange-500'
                    }`}
                  />
                  <HiLockClosed className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? (
                      <HiEyeOff className="w-5 h-5" />
                    ) : (
                      <HiEye className="w-5 h-5" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1.5 text-xs text-red-400 font-medium">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Botón submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full px-4 py-3.5 bg-gradient-to-b from-orange-500 to-orange-600 text-white rounded-xl font-semibold text-sm hover:from-orange-600 hover:to-orange-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-orange-500/30 hover:shadow-xl hover:shadow-orange-500/40 transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Iniciando sesión...
                  </span>
                ) : (
                  'Iniciar Sesión'
                )}
              </button>
            </form>
          </div>
        </motion.div>
      </div>

      {/* Footer */}
      <div className="relative z-10">
        <Footer darkMode={true} />
      </div>
    </div>
  );
}
