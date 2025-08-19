import { Controller, Get, Post, Delete, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ThrottleModerate, ThrottleReadHeavy } from '../../shared/decorators/throttle.decorator';
import { TeamService } from './team.service';
import { CreateTeamDto, TeamAssignmentDto } from './dto/team.dto';

@ApiTags('teams')
@Controller('teams')
export class TeamController {
  constructor(private readonly teamService: TeamService) {}

  @Post()
  @ThrottleModerate()
  @ApiOperation({ summary: 'Create a new team' })
  async createTeam(@Body() createTeamDto: CreateTeamDto) {
    const team = await this.teamService.createTeam(
      createTeamDto.name,
      createTeamDto.color,
      createTeamDto.description,
    );

    return {
      success: true,
      message: 'Team created successfully',
      data: team,
    };
  }

  @Get()
  @ThrottleReadHeavy()
  @ApiOperation({ summary: 'Get all teams with their player assignments' })
  @ApiResponse({ status: 200, description: 'Success' })
  async getAllTeams() {
    const teams = await this.teamService.getAllTeams();

    return {
      success: true,
      data: teams,
    };
  }

  @Post(':matchId/assign')
  @ThrottleModerate()
  @ApiOperation({ summary: 'Assign player to team for specific match' })
  async assignPlayerToTeam(
    @Param('matchId') matchId: string,
    @Body() assignmentDto: TeamAssignmentDto,
  ) {
    const assignment = await this.teamService.assignPlayerToTeam(
      assignmentDto.playerName,
      assignmentDto.teamId,
      matchId,
    );

    return {
      success: true,
      message: 'Player assigned to team successfully',
      data: assignment,
    };
  }

  @Get('match/:matchId')
  @ThrottleReadHeavy()
  @ApiOperation({ summary: 'Get teams for specific match' })
  @ApiResponse({ status: 200, description: 'Success' })
  @ApiResponse({ status: 404, description: 'Not found' })
  async getMatchTeams(@Param('matchId') matchId: string) {
    const teams = await this.teamService.getMatchTeams(matchId);

    return {
      success: true,
      data: teams,
    };
  }

  @Delete(':teamId')
  @ThrottleModerate()
  @ApiOperation({ summary: 'Delete a team and all its assignments' })
  async deleteTeam(@Param('teamId') teamId: string) {
    await this.teamService.deleteTeam(teamId);

    return {
      success: true,
      message: 'Team deleted successfully',
    };
  }

  @Delete(':matchId/player/:playerId')
  @ThrottleModerate()
  @ApiOperation({ summary: 'Remove player from all teams in a specific match' })
  async removePlayerFromMatch(
    @Param('matchId') matchId: string,
    @Param('playerId') playerId: string,
  ) {
    await this.teamService.removePlayerFromMatch(playerId, matchId);

    return {
      success: true,
      message: 'Player removed from match teams',
    };
  }
}
