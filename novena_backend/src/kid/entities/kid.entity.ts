import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToOne,
  JoinColumn,
  RelationId,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { Asistencia } from '../../asistencia/entities/asistencia.entity';
import { Sexo } from '../../common/enums';

@Entity()
export class Kid {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', unique: true, nullable: true })
  codigo: string | null;

  @Column({ type: 'varchar', unique: true, nullable: true, name: 'qr_code_token' })
  qrCodeToken: string | null;

  @Column({ type: 'varchar', nullable: true, default: null })
  primerNombre: string | null;

  @Column({ type: 'varchar', nullable: true, default: null })
  segundoNombre: string | null;

  @Column({ type: 'varchar', nullable: true, default: null })
  primerApellido: string | null;

  @Column({ type: 'varchar', nullable: true, default: null })
  segundoApellido: string | null;

  @Column()
  edad: number;

  @Column({
    type: 'varchar',
    enum: Sexo,
  })
  sexo: Sexo;

  @ManyToOne(() => User, (user) => user.kids, { nullable: false })
  @JoinColumn({ name: 'created_by_user_id' })
  createdBy: User;

  @RelationId((kid: Kid) => kid.createdBy)
  createdByUserId: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'updated_by_user_id' })
  updatedBy: User | null;

  @RelationId((kid: Kid) => kid.updatedBy)
  updatedByUserId: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ type: 'boolean', default: false, name: 'carnet_impreso' })
  carnetImpreso: boolean;

  @Column({ type: 'timestamptz', nullable: true, name: 'carnet_impreso_at' })
  carnetImpresoAt: Date | null;

  @OneToOne(() => Asistencia, (asistencia) => asistencia.kid, { cascade: true })
  asistencia: Asistencia;
}

