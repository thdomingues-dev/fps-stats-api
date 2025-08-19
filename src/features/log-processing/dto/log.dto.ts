import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LogUploadDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  file: Express.Multer.File;

  @ApiProperty({ required: false, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description too long' })
  description?: string;
}

export class LogProcessTextDto {
  @ApiProperty({ description: 'Log content to process' })
  @IsNotEmpty({ message: 'Log content is required' })
  @IsString()
  content: string;

  @ApiProperty({ required: false, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description too long' })
  description?: string;
}
