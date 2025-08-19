import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { PlayerMatchStats } from '../player-stats/entities/player-match-stats.entity';

@Entity('matches')
@Index('idx_matches_list_optimized', ['startTime', 'status'])
export class Match {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  gameMatchId: string;

  @Column()
  startTime: Date;

  @Column({ nullable: true })
  endTime: Date;

  @Column({ default: 'active' })
  status: 'active' | 'finished';

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => PlayerMatchStats, stats => stats.match)
  playerStats: PlayerMatchStats[];
}
