import { BadRequestException } from '@nestjs/common';

export class InvalidLogFormatException extends BadRequestException {
  constructor(line: string) {
    super(`Invalid log format detected in line: "${line}". Please check the log file structure.`);
    this.name = 'InvalidLogFormatException';
  }
}
