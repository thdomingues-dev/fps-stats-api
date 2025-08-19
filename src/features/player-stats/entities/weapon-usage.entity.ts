import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { Player } from './player.entity';
import { Match } from '../../match-management/match.entity';

@Entity('weapon_usage')
@Index('idx_weapon_usage_unique', ['playerId', 'matchId', 'weaponName'], { unique: true })
@Index('idx_weapon_usage_favorite', ['playerId', 'matchId', 'killCount'])
export class WeaponUsage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  weaponName: string;

  @Column({ default: 0 })
  killCount: number;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Player)
  @JoinColumn({ name: 'playerId' })
  player: Player;

  @Column()
  playerId: string;

  @ManyToOne(() => Match)
  @JoinColumn({ name: 'matchId' })
  match: Match;

  @Column()
  matchId: string;
}
