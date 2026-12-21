import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Kid } from './kid.entity';
import { User } from '../../auth/entities/user.entity';

export type CarnetReimpresionEstado = 'pendiente' | 'impresa' | 'cancelada';

@Entity('carnet_reimpresion')
export class CarnetReimpresion {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Kid, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'kid_id' })
  kid: Kid;

  @Column({ type: 'varchar', default: 'pendiente' })
  estado: CarnetReimpresionEstado;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'solicitada_por_user_id' })
  solicitadaPor: User;

  @CreateDateColumn({ name: 'solicitada_at' })
  solicitadaAt: Date;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'impresa_por_user_id' })
  impresaPor: User | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'impresa_at' })
  impresaAt: Date | null;
}
