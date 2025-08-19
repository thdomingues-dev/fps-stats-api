import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ThrottleFrequent } from '../../shared/decorators/throttle.decorator';
import { PlayerStatsService } from './player-stats.service';

@ApiTags('players')
@Controller('players')
export class PlayerStatsController {
  constructor(private readonly playerStatsService: PlayerStatsService) {}

  @Get('stats')
  @ThrottleFrequent()
  @ApiOperation({ summary: 'Get player statistics' })
  @ApiQuery({
    name: 'playerId',
    required: false,
    description: 'Filter by specific player UUID',
    example: 'bf61e8d4-3ad8-455d-901a-62ae08f07342',
  })
  @ApiQuery({
    name: 'matchId',
    required: false,
    description: 'Filter by specific match UUID',
    example: 'e877e16a-8f61-4123-a6e4-2f1affb71720',
  })
  async getPlayerStats(@Query('playerId') playerId?: string, @Query('matchId') matchId?: string) {
    const stats = await this.playerStatsService.getPlayerMatchStats(playerId, matchId);
    return {
      success: true,
      data: stats,
    };
  }
}
