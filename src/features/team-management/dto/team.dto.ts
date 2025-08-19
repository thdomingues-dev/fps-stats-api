import { createZodDto } from 'nestjs-zod';
import {
  createTeamSchema,
  teamAssignmentSchema,
  updateTeamSchema,
  getTeamsByMatchSchema,
  deleteTeamSchema,
} from '../schemas/team.schema';

export class CreateTeamDto extends createZodDto(createTeamSchema) {}

export class TeamAssignmentDto extends createZodDto(teamAssignmentSchema) {}

export class UpdateTeamDto extends createZodDto(updateTeamSchema) {}

export class GetTeamsByMatchDto extends createZodDto(getTeamsByMatchSchema) {}

export class DeleteTeamDto extends createZodDto(deleteTeamSchema) {}
