import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Match } from './match.entity';

@Injectable()
export class MatchService {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
  ) {}

  async createMatch(gameMatchId: string, startTime: Date): Promise<Match> {
    const existingMatch = await this.matchRepository.findOne({
      where: { gameMatchId },
    });

    if (existingMatch) {
      return existingMatch;
    }

    const match = this.matchRepository.create({
      gameMatchId,
      startTime,
      status: 'active',
    });
    return this.matchRepository.save(match);
  }

  async endMatch(matchId: string, endTime: Date): Promise<Match> {
    const match = await this.matchRepository.findOne({ where: { id: matchId } });
    if (!match) {
      throw new NotFoundException(`Match with ID ${matchId} not found`);
    }

    match.endTime = endTime;
    match.status = 'finished';
    return this.matchRepository.save(match);
  }

  async findById(id: string): Promise<Match> {
    const match = await this.matchRepository.findOne({ where: { id } });
    if (!match) {
      throw new NotFoundException(`Match with ID ${id} not found`);
    }
    return match;
  }

  async findByGameMatchId(gameMatchId: string): Promise<Match> {
    const match = await this.matchRepository.findOne({ where: { gameMatchId } });
    if (!match) {
      throw new NotFoundException(`Match with Game ID ${gameMatchId} not found`);
    }
    return match;
  }

  async findAll(): Promise<Match[]> {
    return this.matchRepository.find({
      order: { startTime: 'DESC' },
    });
  }
}
