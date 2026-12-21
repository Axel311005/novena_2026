export type Sexo = 'masculino' | 'femenino';

export interface Nino {
  id: number;
  codigo?: string | null;
  qrCodeToken?: string | null;
  primerNombre: string | null;
  segundoNombre?: string | null;
  primerApellido: string | null;
  segundoApellido?: string | null;
  edad: number;
  sexo: Sexo;
  carnetImpreso?: boolean;
  carnetImpresoAt?: string | null;
  reimpresion?: boolean;
  reimpresionId?: number | null;
  createdAt?: string;
  updatedAt?: string;
  createdByUserId?: string;
  updatedByUserId?: string | null;
}

export interface CreateNinoDto {
  primerNombre?: string | null;
  segundoNombre?: string | null;
  primerApellido?: string | null;
  segundoApellido?: string | null;
  edad: number;
  sexo: Sexo;
}

export interface UpdateNinoDto extends Partial<CreateNinoDto> {}

export interface CarnetReimpresionHistorial {
  id: number;
  kidId: number | null;
  codigo: string | null;
  nombre: string;
  solicitadaPorEmail: string;
  solicitadaAt: string;
  impresaPorEmail: string;
  impresaAt: string | null;
}

