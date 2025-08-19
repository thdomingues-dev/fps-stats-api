import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
  Column,
} from 'typeorm';
import { Player } from '../../player-stats/entities/player.entity';
import { Team } from './team.entity';
import { Match } from '../../match-management/match.entity';

@Entity('player_team_assignments')
@Index(['playerId', 'matchId'], { unique: true })
export class PlayerTeamAssignment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Player)
  @JoinColumn({ name: 'playerId' })
  player: Player;

  @Column()
  playerId: string;

  @ManyToOne(() => Team)
  @JoinColumn({ name: 'teamId' })
  team: Team;

  @Column()
  teamId: string;

  @ManyToOne(() => Match)
  @JoinColumn({ name: 'matchId' })
  match: Match;

  @Column()
  matchId: string;

  @CreateDateColumn()
  createdAt: Date;
}
