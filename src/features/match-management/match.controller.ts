import { Controller, Get, Post, Put, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ThrottleModerate, ThrottleReadHeavy } from '../../shared/decorators/throttle.decorator';
import { MatchService } from './match.service';
import { CreateMatchDto, EndMatchDto } from './dto/match.dto';

@ApiTags('matches')
@Controller('matches')
export class MatchController {
  constructor(private readonly matchService: MatchService) {}

  @Post()
  @ThrottleModerate()
  @ApiOperation({ summary: 'Create a new match' })
  async createMatch(@Body() createDto: CreateMatchDto) {
    const match = await this.matchService.createMatch(createDto.gameMatchId, createDto.startTime);
    return {
      success: true,
      data: match,
    };
  }

  @Put(':id/end')
  @ThrottleModerate()
  @ApiOperation({ summary: 'End a match' })
  async endMatch(@Param('id') id: string, @Body() endDto: EndMatchDto) {
    const match = await this.matchService.endMatch(id, endDto.endTime);
    return {
      success: true,
      data: match,
    };
  }

  @Get(':id')
  @ThrottleReadHeavy()
  @ApiOperation({ summary: 'Get match by ID' })
  async getMatch(@Param('id') id: string) {
    const match = await this.matchService.findById(id);
    return {
      success: true,
      data: match,
    };
  }

  @Get()
  @ThrottleReadHeavy()
  @ApiOperation({ summary: 'Get all matches' })
  async getAllMatches() {
    const matches = await this.matchService.findAll();
    return {
      success: true,
      data: matches,
    };
  }
}
