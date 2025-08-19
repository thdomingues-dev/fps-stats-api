import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { fileUploadSchema } from '../schemas/common.schema';

@Injectable()
export class ZodFileValidationPipe implements PipeTransform {
  transform(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    try {
      return fileUploadSchema.parse(file);
    } catch (error) {
      const errorMessages = error.errors?.map((err: any) => err.message) || [error.message];
      throw new BadRequestException(`File validation failed: ${errorMessages.join(', ')}`);
    }
  }
}
