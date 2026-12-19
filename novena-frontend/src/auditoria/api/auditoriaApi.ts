import { novenaApi } from '@/shared/api/novenaApi';
import type { AuditoriaResponse } from '../types/auditoria.interface';

export const auditoriaApi = {
  get: async (params: {
    limit: number;
    offset: number;
    q?: string;
  }): Promise<AuditoriaResponse> => {
    const { data } = await novenaApi.get<AuditoriaResponse>('/auditoria', {
      params,
    });
    return data;
  },
};
