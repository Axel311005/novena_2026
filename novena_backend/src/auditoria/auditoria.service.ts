import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Kid } from '../kid/entities/kid.entity';
import { Asistencia } from '../asistencia/entities/asistencia.entity';
import { Configuracion } from '../configuracion/entities/configuracion.entity';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { User } from '../auth/entities/user.entity';

const SEARCH =
  '(COALESCE(kid.primerNombre, \'\') ILIKE :q OR COALESCE(kid.segundoNombre, \'\') ILIKE :q OR COALESCE(kid.primerApellido, \'\') ILIKE :q OR COALESCE(kid.segundoApellido, \'\') ILIKE :q OR COALESCE(kid.codigo, \'\') ILIKE :q)';

@Injectable()
export class AuditoriaService {
  constructor(
    @InjectRepository(Kid)
    private readonly kidRepository: Repository<Kid>,
    @InjectRepository(Asistencia)
    private readonly asistenciaRepository: Repository<Asistencia>,
    @InjectRepository(Configuracion)
    private readonly configuracionRepository: Repository<Configuracion>,
  ) {}

  async find(pagination: PaginationQueryDto) {
    const limit = pagination.limit ?? 10;
    const offset = pagination.offset ?? 0;
    const q = pagination.q?.trim();

    const [ninos, asistencias, configuracion] = await Promise.all([
      this.findNinos(limit, offset, q),
      this.findAsistencias(limit, offset, q),
      this.findConfiguracion(),
    ]);

    return { ninos, asistencias, configuracion };
  }

  private async findNinos(limit: number, offset: number, q?: string) {
    const query = this.kidRepository
      .createQueryBuilder('kid')
      .leftJoinAndSelect('kid.createdBy', 'createdBy')
      .leftJoinAndSelect('kid.updatedBy', 'updatedBy');

    if (q) {
      query.where(SEARCH, { q: `%${q}%` });
    }

    const total = await query.clone().getCount();
    const rows = await query
      .orderBy('kid.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();

    return {
      data: rows.map((kid) => ({
        id: kid.id,
        codigo: kid.codigo,
        nombre: this.fullName(kid),
        edad: kid.edad,
        createdByEmail: this.emailOf(kid.createdBy),
        createdAt: kid.createdAt,
        updatedByEmail: this.emailOf(kid.updatedBy),
        updatedAt: kid.updatedAt,
      })),
      total,
      limit,
      offset,
    };
  }

  private async findAsistencias(limit: number, offset: number, q?: string) {
    const query = this.asistenciaRepository
      .createQueryBuilder('asistencia')
      .leftJoinAndSelect('asistencia.kid', 'kid')
      .leftJoinAndSelect('asistencia.createdBy', 'createdBy')
      .leftJoinAndSelect('asistencia.updatedBy', 'updatedBy');

    if (q) {
      query.where(SEARCH, { q: `%${q}%` });
    }

    const total = await query.clone().getCount();
    const rows = await query
      .orderBy('asistencia.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();

    return {
      data: rows.map((asistencia) => ({
        id: asistencia.id,
        kidId: asistencia.kid?.id ?? null,
        codigo: asistencia.kid?.codigo ?? null,
        nombre: asistencia.kid ? this.fullName(asistencia.kid) : 'Sin niño',
        createdByEmail: this.emailOf(asistencia.createdBy),
        createdAt: asistencia.createdAt,
        updatedByEmail: this.emailOf(asistencia.updatedBy),
        updatedAt: asistencia.updatedAt,
      })),
      total,
      limit,
      offset,
    };
  }

  private async findConfiguracion() {
    const config = await this.configuracionRepository.findOne({
      where: {},
      order: { id: 'ASC' },
      relations: ['updatedBy'],
    });

    if (!config) return null;

    return {
      id: config.id,
      diaActivo: config.diaActivo,
      estaActiva: config.estaActiva,
      nombreNovena: config.nombreNovena,
      anio: config.anio,
      updatedByEmail: this.emailOf(config.updatedBy),
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    };
  }

  private fullName(kid: Pick<Kid, 'primerNombre' | 'segundoNombre' | 'primerApellido' | 'segundoApellido'>) {
    return (
      [kid.primerNombre, kid.segundoNombre, kid.primerApellido, kid.segundoApellido]
        .filter(Boolean)
        .join(' ') || 'Sin nombre'
    );
  }

  private emailOf(user: User | null | undefined) {
    return user?.email ?? '';
  }
}
