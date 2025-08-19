import { createZodDto } from 'nestjs-zod';
import {
  getMatchRankingSchema,
  getGlobalRankingSchema,
  rankingFiltersSchema,
  comparePlayersSchema,
} from '../schemas/ranking.schema';

export class GetMatchRankingDto extends createZodDto(getMatchRankingSchema) {}

export class GetGlobalRankingDto extends createZodDto(getGlobalRankingSchema) {}

export class RankingFiltersDto extends createZodDto(rankingFiltersSchema) {}

export class ComparePlayersDto extends createZodDto(comparePlayersSchema) {}
