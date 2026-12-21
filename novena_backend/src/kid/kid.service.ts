import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import * as crypto from 'crypto';
import { Kid } from './entities/kid.entity';
import { CarnetReimpresion } from './entities/carnet-reimpresion.entity';
import { CreateKidDto, MarkCarnetsImpresosDto, SolicitarReimpresionDto, UpdateKidDto } from './dto';
import { User } from '../auth/entities/user.entity';
import { Asistencia } from '../asistencia/entities/asistencia.entity';
import { ConfiguracionService } from '../configuracion/configuracion.service';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@Injectable()
export class KidService {
  private readonly logger = new Logger(KidService.name);

  constructor(
    @InjectRepository(Kid)
    private readonly kidRepository: Repository<Kid>,
    @InjectRepository(Asistencia)
    private readonly asistenciaRepository: Repository<Asistencia>,
    @InjectRepository(CarnetReimpresion)
    private readonly reimpresionRepository: Repository<CarnetReimpresion>,
    private readonly configuracionService: ConfiguracionService,
  ) {}

  private normalizeName(value?: string | null): string {
    return (value ?? '').trim().toLowerCase();
  }

  private async assertNotRecentDuplicate(
    createKidDto: CreateKidDto,
    user: User,
  ): Promise<void> {
    const since = new Date(Date.now() - 60_000);
    const duplicate = await this.kidRepository
      .createQueryBuilder('kid')
      .innerJoin('kid.createdBy', 'creator')
      .where('creator.id = :userId', { userId: user.id })
      .andWhere('kid.createdAt >= :since', { since })
      .andWhere('kid.edad = :edad', { edad: createKidDto.edad })
      .andWhere('kid.sexo = :sexo', { sexo: createKidDto.sexo })
      .andWhere(
        `LOWER(TRIM(COALESCE(kid."primerNombre", ''))) = :primerNombre`,
        { primerNombre: this.normalizeName(createKidDto.primerNombre) },
      )
      .andWhere(
        `LOWER(TRIM(COALESCE(kid."segundoNombre", ''))) = :segundoNombre`,
        { segundoNombre: this.normalizeName(createKidDto.segundoNombre) },
      )
      .andWhere(
        `LOWER(TRIM(COALESCE(kid."primerApellido", ''))) = :primerApellido`,
        { primerApellido: this.normalizeName(createKidDto.primerApellido) },
      )
      .andWhere(
        `LOWER(TRIM(COALESCE(kid."segundoApellido", ''))) = :segundoApellido`,
        { segundoApellido: this.normalizeName(createKidDto.segundoApellido) },
      )
      .getOne();

    if (duplicate) {
      throw new BadRequestException(
        'Este niño acaba de registrarse. No se creó otro registro. Espera un minuto si necesitas anotar a otro con los mismos datos.',
      );
    }
  }

  async create(createKidDto: CreateKidDto, user: User): Promise<Kid> {
    await this.assertNotRecentDuplicate(createKidDto, user);

    try {
      const qrCodeToken = crypto.randomUUID();

      const kid = this.kidRepository.create({
        primerNombre: createKidDto.primerNombre ?? null,
        segundoNombre: createKidDto.segundoNombre ?? null,
        primerApellido: createKidDto.primerApellido ?? null,
        segundoApellido: createKidDto.segundoApellido ?? null,
        edad: createKidDto.edad,
        sexo: createKidDto.sexo,
        qrCodeToken,
        createdBy: user,
      });

      const savedKid = await this.kidRepository.save(kid);

      // Generar código amigable único tipo NOV-0001
      savedKid.codigo = `NOV-${savedKid.id.toString().padStart(4, '0')}`;
      await this.kidRepository.save(savedKid);

      // Obtener configuración para determinar asistencia inicial
      const config = await this.configuracionService.getConfiguracion();

      const initialDays: Record<string, boolean> = {
        day1: false,
        day2: false,
        day3: false,
        day4: false,
        day5: false,
        day6: false,
        day7: false,
        day8: false,
        day9: false,
      };

      if (config.estaActiva && config.autoMarcarAsistenciaCreacion) {
        const dayProp = `day${config.diaActivo}`;
        initialDays[dayProp] = true;
      }

      // Buscar si existe asistencia (por si acaso) o crear nueva
      let asistencia = await this.asistenciaRepository.findOne({
        where: { kid: { id: savedKid.id } },
      });

      if (!asistencia) {
        asistencia = this.asistenciaRepository.create({
          kid: savedKid,
          createdBy: user,
          ...initialDays,
        });
      } else {
        Object.assign(asistencia, initialDays);
        asistencia.updatedBy = user;
      }

      await this.asistenciaRepository.save(asistencia);

      return await this.findOne(savedKid.id);
    } catch (error) {
      this.logger.error('Error al crear niño:', error);
      throw new BadRequestException('Error al crear el registro del niño');
    }
  }

  async findAll(
    paginationDto: PaginationQueryDto = {},
  ): Promise<{ data: Kid[]; total: number; limit: number; offset: number }> {
    const { limit = 10, offset = 0, q } = paginationDto;

    // QueryBuilder para obtener los datos con relaciones
    const queryBuilder = this.kidRepository
      .createQueryBuilder('kid')
      .leftJoinAndSelect('kid.createdBy', 'createdBy')
      .leftJoinAndSelect('kid.updatedBy', 'updatedBy')
      .leftJoinAndSelect('kid.asistencia', 'asistencia');

    // QueryBuilder para contar (sin relaciones ni ordenamiento)
    const countQueryBuilder = this.kidRepository
      .createQueryBuilder('kid');

    // Aplicar búsqueda si se proporciona el parámetro q
    if (q) {
      const searchCondition =
        '(COALESCE(kid.primerNombre, \'\') ILIKE :q OR COALESCE(kid.segundoNombre, \'\') ILIKE :q OR COALESCE(kid.primerApellido, \'\') ILIKE :q OR COALESCE(kid.segundoApellido, \'\') ILIKE :q OR COALESCE(kid.codigo, \'\') ILIKE :q)';
      queryBuilder.where(searchCondition, { q: `%${q}%` });
      countQueryBuilder.where(searchCondition, { q: `%${q}%` });
    }

    // Ordenar por el último registro creado (más reciente primero)
    queryBuilder.orderBy('kid.createdAt', 'DESC');

    // Obtener el total antes de aplicar paginación
    const total = await countQueryBuilder.getCount();

    // Aplicar paginación y obtener los datos
    const data = await queryBuilder
      .skip(offset)
      .take(limit)
      .getMany();

    return {
      data,
      total,
      limit,
      offset,
    };
  }

  async findOne(id: number): Promise<Kid> {
    const kid = await this.kidRepository.findOne({
      where: { id },
      relations: ['createdBy', 'updatedBy', 'asistencia'],
    });

    if (!kid) {
      throw new NotFoundException(`Niño con id ${id} no encontrado`);
    }

    return kid;
  }

  async findByQrToken(qrCodeToken: string): Promise<Kid | null> {
    return await this.kidRepository.findOne({
      where: { qrCodeToken },
      relations: ['asistencia', 'createdBy'],
    });
  }

  async findByCodigo(codigo: string): Promise<Kid | null> {
    return await this.kidRepository.findOne({
      where: { codigo },
      relations: ['asistencia', 'createdBy'],
    });
  }

  async update(id: number, updateKidDto: UpdateKidDto, user: User): Promise<Kid> {
    const kid = await this.findOne(id);

    Object.assign(kid, updateKidDto);
    kid.updatedBy = user;

    return await this.kidRepository.save(kid);
  }

  async findForCarnets(options: { soloNuevos?: boolean; q?: string }): Promise<any[]> {
    const { soloNuevos = false, q } = options;

    const queryBuilder = this.kidRepository
      .createQueryBuilder('kid')
      .leftJoinAndSelect('kid.asistencia', 'asistencia');

    if (q) {
      const searchCondition =
        '(COALESCE(kid.primerNombre, \'\') ILIKE :q OR COALESCE(kid.segundoNombre, \'\') ILIKE :q OR COALESCE(kid.primerApellido, \'\') ILIKE :q OR COALESCE(kid.segundoApellido, \'\') ILIKE :q OR COALESCE(kid.codigo, \'\') ILIKE :q)';
      queryBuilder.andWhere(searchCondition, { q: `%${q}%` });
    }

    const attendanceSumSql = `(
      (CASE WHEN asistencia.day1 = true THEN 1 ELSE 0 END) +
      (CASE WHEN asistencia.day2 = true THEN 1 ELSE 0 END) +
      (CASE WHEN asistencia.day3 = true THEN 1 ELSE 0 END) +
      (CASE WHEN asistencia.day4 = true THEN 1 ELSE 0 END) +
      (CASE WHEN asistencia.day5 = true THEN 1 ELSE 0 END) +
      (CASE WHEN asistencia.day6 = true THEN 1 ELSE 0 END) +
      (CASE WHEN asistencia.day7 = true THEN 1 ELSE 0 END) +
      (CASE WHEN asistencia.day8 = true THEN 1 ELSE 0 END) +
      (CASE WHEN asistencia.day9 = true THEN 1 ELSE 0 END)
    )`;

    if (String(soloNuevos) === 'true' || soloNuevos === true) {
      queryBuilder.andWhere(
        `(
          ${attendanceSumSql} = 1
          OR (kid.created_at AT TIME ZONE 'America/Managua')::date
            = (NOW() AT TIME ZONE 'America/Managua')::date
        )`,
      );
      queryBuilder.andWhere(
        '(kid.carnetImpreso = :carnetImpreso OR kid.carnetImpreso IS NULL)',
        { carnetImpreso: false },
      );
    }

    queryBuilder.orderBy('kid.id', 'DESC');

    const kids = await queryBuilder.getMany();
    const pendingReprints = await this.reimpresionRepository.find({
      where: { estado: 'pendiente' },
      relations: ['kid', 'kid.asistencia'],
    });
    const reprintByKidId = new Map(pendingReprints.map((item) => [item.kid.id, item]));

    const mapped = kids.map((k) => this.toCarnetKid(k, reprintByKidId.get(k.id)));

    if (String(soloNuevos) === 'true' || soloNuevos === true) {
      const present = new Set(mapped.map((kid) => kid.id));
      const term = q?.trim().toLowerCase();
      for (const reprint of pendingReprints) {
        if (present.has(reprint.kid.id)) continue;
        const carnetKid = this.toCarnetKid(reprint.kid, reprint);
        if (term && !this.matchesCarnetSearch(carnetKid, term)) continue;
        mapped.push(carnetKid);
      }
    }

    return mapped;
  }

  async solicitarReimpresion(dto: SolicitarReimpresionDto, user: User) {
    const kid = await this.kidRepository.findOne({ where: { id: dto.kidId } });
    if (!kid) {
      throw new NotFoundException('El niño no existe');
    }
    if (!kid.carnetImpreso) {
      throw new BadRequestException('Solo se puede reimprimir un carnet que ya fue impreso');
    }

    const existing = await this.reimpresionRepository.findOne({
      where: { kid: { id: kid.id }, estado: 'pendiente' },
    });
    if (existing) {
      throw new BadRequestException('Ese carnet ya está en la cola de reimpresión');
    }

    const reprint = this.reimpresionRepository.create({
      kid,
      estado: 'pendiente',
      solicitadaPor: user,
    });
    const saved = await this.reimpresionRepository.save(reprint);
    return { id: saved.id, kidId: kid.id, estado: saved.estado };
  }

  async cancelarReimpresion(id: number) {
    const reprint = await this.reimpresionRepository.findOne({ where: { id } });
    if (!reprint) {
      throw new NotFoundException('La reimpresión no existe');
    }
    if (reprint.estado !== 'pendiente') {
      throw new BadRequestException('Solo se puede cancelar una reimpresión pendiente');
    }
    reprint.estado = 'cancelada';
    await this.reimpresionRepository.save(reprint);
    return { id: reprint.id, estado: reprint.estado };
  }

  async listarReimpresionesImpresas() {
    const rows = await this.reimpresionRepository.find({
      where: { estado: 'impresa' },
      relations: ['kid', 'solicitadaPor', 'impresaPor'],
      order: { impresaAt: 'DESC' },
    });

    return rows.map((row) => this.toReimpresionHistorial(row));
  }

  toReimpresionHistorial(row: CarnetReimpresion) {
    return {
      id: row.id,
      kidId: row.kid?.id ?? null,
      codigo: row.kid?.codigo ?? null,
      nombre: row.kid ? this.fullKidName(row.kid) : 'Sin niño',
      solicitadaPorEmail: row.solicitadaPor?.email ?? '',
      solicitadaAt: row.solicitadaAt,
      impresaPorEmail: row.impresaPor?.email ?? '',
      impresaAt: row.impresaAt,
    };
  }

  async setCarnetsImpresos(
    dto: MarkCarnetsImpresosDto,
    user: User,
  ): Promise<{ updated: number; impreso: boolean }> {
    const ids = Array.from(new Set(dto.ids));
    const kids = await this.kidRepository.find({ where: { id: In(ids) } });

    if (kids.length !== ids.length) {
      throw new BadRequestException('Uno o más niños no existen');
    }

    const now = new Date();
    const kidsToSave: Kid[] = [];
    for (const kid of kids) {
      if (dto.impreso && kid.carnetImpreso) {
        await this.cerrarReimpresion(kid, user, now);
        continue;
      }

      kid.carnetImpreso = dto.impreso;
      kid.carnetImpresoAt = dto.impreso ? now : null;
      kid.updatedBy = user;
      kidsToSave.push(kid);

      if (!dto.impreso) {
        await this.cancelarReimpresionesPendientes(kid.id);
      }
    }

    if (kidsToSave.length > 0) {
      await this.kidRepository.save(kidsToSave);
    }

    return { updated: kids.length, impreso: dto.impreso };
  }

  private async cerrarReimpresion(kid: Kid, user: User, now: Date) {
    const pending = await this.reimpresionRepository.findOne({
      where: { kid: { id: kid.id }, estado: 'pendiente' },
    });

    if (!pending) return;

    pending.estado = 'impresa';
    pending.impresaPor = user;
    pending.impresaAt = now;
    await this.reimpresionRepository.save(pending);
  }

  private async cancelarReimpresionesPendientes(kidId: number) {
    const pending = await this.reimpresionRepository.find({
      where: { kid: { id: kidId }, estado: 'pendiente' },
    });
    for (const reprint of pending) {
      reprint.estado = 'cancelada';
    }
    if (pending.length > 0) {
      await this.reimpresionRepository.save(pending);
    }
  }

  private toCarnetKid(k: Kid, reprint?: CarnetReimpresion) {
    const a = k.asistencia;
    const totalAsistencias = a
      ? [a.day1, a.day2, a.day3, a.day4, a.day5, a.day6, a.day7, a.day8, a.day9].filter(Boolean).length
      : 0;
    return {
      id: k.id,
      codigo: k.codigo,
      qrCodeToken: k.qrCodeToken,
      primerNombre: k.primerNombre,
      segundoNombre: k.segundoNombre,
      primerApellido: k.primerApellido,
      segundoApellido: k.segundoApellido,
      edad: k.edad,
      sexo: k.sexo,
      totalAsistencias,
      carnetImpreso: k.carnetImpreso ?? false,
      carnetImpresoAt: k.carnetImpresoAt,
      createdAt: k.createdAt,
      reimpresion: Boolean(reprint),
      reimpresionId: reprint?.id ?? null,
    };
  }

  private matchesCarnetSearch(
    kid: { primerNombre: string | null; segundoNombre: string | null; primerApellido: string | null; segundoApellido: string | null; codigo: string | null },
    term: string,
  ) {
    const nombre = `${kid.primerNombre || ''} ${kid.segundoNombre || ''} ${kid.primerApellido || ''} ${kid.segundoApellido || ''}`.toLowerCase();
    return nombre.includes(term) || (kid.codigo || '').toLowerCase().includes(term);
  }

  private fullKidName(kid: Pick<Kid, 'primerNombre' | 'segundoNombre' | 'primerApellido' | 'segundoApellido'>) {
    return (
      [kid.primerNombre, kid.segundoNombre, kid.primerApellido, kid.segundoApellido]
        .filter(Boolean)
        .join(' ') || 'Sin nombre'
    );
  }

  async remove(id: number): Promise<void> {
    const kid = await this.findOne(id);
    await this.kidRepository.remove(kid);
  }
}

