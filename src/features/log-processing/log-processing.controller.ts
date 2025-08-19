import {
  Controller,
  Post,
  UploadedFile,
  Body,
  UseInterceptors,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiConsumes } from '@nestjs/swagger';
import { ThrottleCritical, ThrottleModerate } from '../../shared/decorators/throttle.decorator';
import { LogProcessorService } from './log-processor.service';
import { GAME_CONSTANTS } from '../../shared/constants';
import { LogProcessTextDto } from './dto/log.dto';
import { ZodFileValidationPipe } from '../../shared/pipes/zod-file-validation.pipe';

@ApiTags('logs')
@Controller('logs')
export class LogProcessingController {
  private readonly logger = new Logger(LogProcessingController.name);

  constructor(private readonly logProcessorService: LogProcessorService) {}

  @Post('upload')
  @ThrottleCritical()
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload and process log file' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 200, description: 'Success' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async uploadLog(
    @UploadedFile(ZodFileValidationPipe) file: Express.Multer.File,
    @Body() _body: { description?: string },
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    if (file.size > GAME_CONSTANTS.MAX_LOG_FILE_SIZE_BYTES) {
      throw new BadRequestException('File too large (maximum 10MB)');
    }

    if (!GAME_CONSTANTS.ALLOWED_LOG_MIME_TYPES.includes(file.mimetype as any)) {
      throw new BadRequestException('Unsupported file type');
    }

    try {
      const content = file.buffer.toString('utf-8');
      const result = await this.logProcessorService.processLogFile(content);

      return {
        success: true,
        message: 'Log processed successfully',
        data: {
          filename: file.originalname,
          ...result,
        },
      };
    } catch (error) {
      this.logger.error(`Error processing log file: ${error.message}`, error.stack);
      throw new BadRequestException(`Error processing log: ${error.message}`);
    }
  }

  @Post('process-text')
  @ThrottleModerate()
  @ApiOperation({ summary: 'Process log content via text' })
  async processLogText(@Body() processDto: LogProcessTextDto) {
    Logger.log(processDto);
    if (!processDto.content) {
      throw new BadRequestException('Log content is required');
    }

    try {
      const result = await this.logProcessorService.processLogFile(processDto.content);
      return {
        success: true,
        message: 'Log processed successfully',
        data: result,
      };
    } catch (error) {
      this.logger.error(`Error processing log text: ${error.message}`, error.stack);
      throw new BadRequestException(`Error processing log: ${error.message}`);
    }
  }
}
