export interface AuditoriaActor {
  createdByEmail: string;
  createdAt: string;
  updatedByEmail: string;
  updatedAt: string;
}

export interface AuditoriaNino extends AuditoriaActor {
  id: number;
  codigo: string | null;
  nombre: string;
  edad: number;
}

export interface AuditoriaAsistencia extends AuditoriaActor {
  id: number;
  kidId: number | null;
  codigo: string | null;
  nombre: string;
}

export interface AuditoriaPagina<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface AuditoriaConfiguracion {
  id: number;
  diaActivo: number;
  estaActiva: boolean;
  nombreNovena: string;
  anio: number;
  updatedByEmail: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditoriaResponse {
  ninos: AuditoriaPagina<AuditoriaNino>;
  asistencias: AuditoriaPagina<AuditoriaAsistencia>;
  configuracion: AuditoriaConfiguracion | null;
}
