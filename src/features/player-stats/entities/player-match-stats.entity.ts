import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { Player } from '../entities/player.entity';
import { Match } from '../../match-management/match.entity';

@Entity('player_match_stats')
@Index(['playerId', 'matchId'], { unique: true })
@Index('idx_player_stats_ranking', ['matchId', 'score', 'frags'])
export class PlayerMatchStats {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: 0 })
  frags: number;

  @Column({ default: 0 })
  deaths: number;

  @Column({ default: 0 })
  score: number;

  @Column({ default: 0 })
  position: number;

  @Column({ nullable: true })
  favoriteWeapon: string;

  @Column({ default: 0 })
  longestKillStreak: number;

  @Column({ default: 0 })
  currentKillStreak: number;

  @Column({ default: false })
  noDeathAward: boolean;

  @Column({ default: false })
  speedKillerAward: boolean;

  @Column({ default: 0 })
  friendlyFireCount: number;

  @Column({ default: 0 })
  friendlyFirePenalty: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => Player, player => player.matchStats)
  @JoinColumn({ name: 'playerId' })
  player: Player;

  @Column()
  playerId: string;

  @ManyToOne(() => Match, match => match.playerStats)
  @JoinColumn({ name: 'matchId' })
  match: Match;

  @Column()
  matchId: string;
}
