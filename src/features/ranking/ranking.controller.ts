import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ThrottleFrequent, ThrottleReadHeavy } from '../../shared/decorators/throttle.decorator';
import { RankingService } from './ranking.service';

@ApiTags('ranking')
@Controller('ranking')
export class RankingController {
  constructor(private readonly rankingService: RankingService) {}

  @Get('matches')
  @ThrottleReadHeavy()
  @ApiOperation({ summary: 'Get all matches with rankings' })
  async getAllMatches() {
    const matches = await this.rankingService.getAllMatches();
    return {
      success: true,
      data: matches,
    };
  }

  @Get('matches/:matchId')
  @ThrottleReadHeavy()
  @ApiOperation({ summary: 'Get specific match ranking by UUID' })
  async getMatchRanking(@Param('matchId') matchId: string) {
    const ranking = await this.rankingService.getMatchRanking(matchId);
    return {
      success: true,
      data: ranking,
    };
  }

  @Get('matches/game/:gameMatchId')
  @ThrottleReadHeavy()
  @ApiOperation({ summary: 'Get ranking by game match ID' })
  async getMatchRankingByGameId(@Param('gameMatchId') gameMatchId: string) {
    const ranking = await this.rankingService.getMatchRankingByGameId(gameMatchId);
    return {
      success: true,
      data: ranking,
    };
  }

  @Get('global')
  @ThrottleFrequent()
  @ApiOperation({ summary: 'Get global player ranking across all matches' })
  async getGlobalRanking() {
    const ranking = await this.rankingService.getGlobalRanking();
    return {
      success: true,
      data: ranking,
    };
  }

  @Get('stats')
  @ThrottleFrequent()
  @ApiOperation({ summary: 'Get general API statistics and overview' })
  async getGeneralStats() {
    const stats = await this.rankingService.getGeneralStats();
    return {
      success: true,
      data: stats,
    };
  }
}
