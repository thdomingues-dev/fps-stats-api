import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { LogProcessingController } from '../log-processing.controller';
import { LogProcessorService } from '../log-processor.service';
import { GAME_CONSTANTS } from '../../../shared/constants';

describe('LogProcessingController', () => {
  let controller: LogProcessingController;
  let logProcessorService: jest.Mocked<LogProcessorService>;

  const mockProcessResult = {
    matchesProcessed: 2,
    eventsProcessed: 10,
  };

  const mockFile: Express.Multer.File = {
    fieldname: 'file',
    originalname: 'test-log.txt',
    encoding: '7bit',
    mimetype: 'text/plain',
    size: 1024,
    buffer: Buffer.from('test log content'),
    destination: '',
    filename: '',
    path: '',
    stream: null as any,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LogProcessingController],
      providers: [
        {
          provide: LogProcessorService,
          useValue: {
            processLogFile: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<LogProcessingController>(LogProcessingController);
    logProcessorService = module.get(LogProcessorService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('uploadLog', () => {
    it('should process uploaded log file successfully', async () => {
      logProcessorService.processLogFile.mockResolvedValue(mockProcessResult);

      const result = await controller.uploadLog(mockFile, { description: 'Test log' });

      expect(logProcessorService.processLogFile).toHaveBeenCalledWith('test log content');
      expect(result).toEqual({
        success: true,
        message: 'Log processed successfully',
        data: {
          filename: 'test-log.txt',
          matchesProcessed: 2,
          eventsProcessed: 10,
        },
      });
    });

    it('should throw BadRequestException when no file is provided', async () => {
      await expect(controller.uploadLog(null as any, {})).rejects.toThrow(
        new BadRequestException('File is required'),
      );
    });

    it('should throw BadRequestException when file is too large', async () => {
      const largeFile = {
        ...mockFile,
        size: GAME_CONSTANTS.MAX_LOG_FILE_SIZE_BYTES + 1,
      };

      await expect(controller.uploadLog(largeFile, {})).rejects.toThrow(
        new BadRequestException('File too large (maximum 10MB)'),
      );
    });

    it('should throw BadRequestException for unsupported file type', async () => {
      const unsupportedFile = {
        ...mockFile,
        mimetype: 'image/jpeg',
      };

      await expect(controller.uploadLog(unsupportedFile, {})).rejects.toThrow(
        new BadRequestException('Unsupported file type'),
      );
    });

    it('should handle processing errors gracefully', async () => {
      logProcessorService.processLogFile.mockRejectedValue(new Error('Database connection failed'));

      await expect(controller.uploadLog(mockFile, {})).rejects.toThrow(
        new BadRequestException('Error processing log: Database connection failed'),
      );
    });

    it('should accept valid MIME types', async () => {
      const textFile = { ...mockFile, mimetype: 'text/plain' };
      const octetStreamFile = { ...mockFile, mimetype: 'application/octet-stream' };

      logProcessorService.processLogFile.mockResolvedValue(mockProcessResult);

      await expect(controller.uploadLog(textFile, {})).resolves.toBeDefined();

      await expect(controller.uploadLog(octetStreamFile, {})).resolves.toBeDefined();
    });

    it('should handle empty file', async () => {
      const emptyFile = {
        ...mockFile,
        size: 0,
        buffer: Buffer.from(''),
      };

      logProcessorService.processLogFile.mockResolvedValue({
        matchesProcessed: 0,
        eventsProcessed: 0,
      });

      const result = await controller.uploadLog(emptyFile, {});

      expect(logProcessorService.processLogFile).toHaveBeenCalledWith('');
      expect(result.data.matchesProcessed).toBe(0);
      expect(result.data.eventsProcessed).toBe(0);
    });

    it('should handle file at maximum size limit', async () => {
      const maxSizeFile = {
        ...mockFile,
        size: GAME_CONSTANTS.MAX_LOG_FILE_SIZE_BYTES,
      };

      logProcessorService.processLogFile.mockResolvedValue(mockProcessResult);

      await expect(controller.uploadLog(maxSizeFile, {})).resolves.toBeDefined();
    });
  });

  describe('processLogText', () => {
    it('should process log text successfully', async () => {
      const logContent = 'test log content';
      logProcessorService.processLogFile.mockResolvedValue(mockProcessResult);

      const result = await controller.processLogText({ content: logContent });

      expect(logProcessorService.processLogFile).toHaveBeenCalledWith(logContent);
      expect(result).toEqual({
        success: true,
        message: 'Log processed successfully',
        data: mockProcessResult,
      });
    });

    it('should handle empty log content', async () => {
      await expect(controller.processLogText({ content: '' })).rejects.toThrow(
        new BadRequestException('Log content is required'),
      );
    });

    it('should handle processing errors gracefully', async () => {
      logProcessorService.processLogFile.mockRejectedValue(new Error('Invalid log format'));

      await expect(controller.processLogText({ content: 'invalid content' })).rejects.toThrow(
        new BadRequestException('Error processing log: Invalid log format'),
      );
    });

    it('should process multi-line log content', async () => {
      const multiLineContent = `
23/04/2019 15:34:22 - New match 11348965 has started
23/04/2019 15:36:04 - Roman killed Nick using M16
23/04/2019 15:39:22 - Match 11348965 has ended
      `.trim();

      logProcessorService.processLogFile.mockResolvedValue({
        matchesProcessed: 1,
        eventsProcessed: 3,
      });

      const result = await controller.processLogText({ content: multiLineContent });

      expect(logProcessorService.processLogFile).toHaveBeenCalledWith(multiLineContent);
      expect(result.data.matchesProcessed).toBe(1);
      expect(result.data.eventsProcessed).toBe(3);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle special characters in filename', async () => {
      const specialCharFile = {
        ...mockFile,
        originalname: 'test-log-with-special-chars_@#$.txt',
      };

      logProcessorService.processLogFile.mockResolvedValue(mockProcessResult);

      const result = await controller.uploadLog(specialCharFile, {});

      expect(result.data.filename).toBe('test-log-with-special-chars_@#$.txt');
    });

    it('should handle unicode content in files', async () => {
      const unicodeContent = 'test with unicode: 测试内容 🎮';
      const unicodeFile = {
        ...mockFile,
        buffer: Buffer.from(unicodeContent, 'utf-8'),
      };

      logProcessorService.processLogFile.mockResolvedValue(mockProcessResult);

      await controller.uploadLog(unicodeFile, {});

      expect(logProcessorService.processLogFile).toHaveBeenCalledWith(unicodeContent);
    });

    it('should handle very large successful processing results', async () => {
      const largeResult = {
        matchesProcessed: 1000,
        eventsProcessed: 50000,
      };

      logProcessorService.processLogFile.mockResolvedValue(largeResult);

      const result = await controller.uploadLog(mockFile, {});

      expect(result.data.matchesProcessed).toBe(1000);
      expect(result.data.eventsProcessed).toBe(50000);
    });
  });
});
