import { createZodDto } from 'nestjs-zod';
import {
  createMatchSchema,
  endMatchSchema,
  updateMatchSchema,
  getMatchSchema,
  listMatchesSchema,
} from '../schemas/match.schema';

export class CreateMatchDto extends createZodDto(createMatchSchema) {}

export class EndMatchDto extends createZodDto(endMatchSchema) {}

export class UpdateMatchDto extends createZodDto(updateMatchSchema) {}

export class GetMatchDto extends createZodDto(getMatchSchema) {}

export class ListMatchesDto extends createZodDto(listMatchesSchema) {}
