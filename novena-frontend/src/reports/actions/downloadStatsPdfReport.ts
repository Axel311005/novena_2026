import { novenaApi } from '@/shared/api/novenaApi';

export const downloadStatsPdfReport = async (): Promise<void> => {
  try {
    const response = await novenaApi.get('/reports/stats-pdf', {
      responseType: 'blob',
    });

    if (response.data.type === 'application/json') {
      const text = await response.data.text();
      const errorData = JSON.parse(text);
      throw new Error(errorData.message || 'Error al generar el reporte PDF');
    }

    if (response.data.size === 0) {
      throw new Error('El archivo PDF está vacío');
    }

    const url = window.URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'estadisticas-novena.pdf');
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
      window.URL.revokeObjectURL(url);
    }, 100);
  } catch (error: any) {
    if (error.code === 'ERR_NETWORK' || error.message?.includes('ERR_CONNECTION_REFUSED')) {
      throw new Error('No se pudo conectar al servidor. Verifica que el backend esté corriendo en http://localhost:3000');
    }

    if (error?.response?.data) {
      if (error.response.data instanceof Blob && error.response.data.type === 'application/json') {
        const text = await error.response.data.text();
        const errorData = JSON.parse(text);
        throw new Error(errorData.message || 'Error al generar el reporte PDF');
      }

      if (typeof error.response.data === 'object' && error.response.data.message) {
        throw new Error(error.response.data.message);
      }
    }

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Error al descargar el reporte PDF. Por favor, intenta nuevamente.');
  }
};
