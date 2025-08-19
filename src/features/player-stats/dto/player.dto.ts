import { createZodDto } from 'nestjs-zod';
import {
  getPlayerSchema,
  getPlayerByNameSchema,
  listPlayersSchema,
  getPlayerMatchStatsSchema,
  updatePlayerStatsSchema,
} from '../schemas/player.schema';

export class GetPlayerDto extends createZodDto(getPlayerSchema) {}

export class GetPlayerByNameDto extends createZodDto(getPlayerByNameSchema) {}

export class ListPlayersDto extends createZodDto(listPlayersSchema) {}

export class GetPlayerMatchStatsDto extends createZodDto(getPlayerMatchStatsSchema) {}

export class UpdatePlayerStatsDto extends createZodDto(updatePlayerStatsSchema) {}
