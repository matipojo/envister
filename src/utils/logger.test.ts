import { logger } from './logger';

describe('logger', () => {
  let consoleLogSpy: jest.SpyInstance;
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  it('should log success messages with checkmark', () => {
    logger.success('Operation completed');
    expect(consoleLogSpy).toHaveBeenCalledWith('✅ Operation completed');
  });

  it('should log error messages with X mark', () => {
    logger.error('Operation failed');
    expect(consoleErrorSpy).toHaveBeenCalledWith('❌ Operation failed');
  });

  it('should log warning messages', () => {
    logger.warn('Warning message');
    expect(consoleLogSpy).toHaveBeenCalledWith('⚠️  Warning message');
  });

  it('should log info messages', () => {
    logger.info('Info message');
    expect(consoleLogSpy).toHaveBeenCalledWith('📋 Info message');
  });

  it('should log all emoji-prefixed messages correctly', () => {
    logger.pulling('Pulling secret');
    logger.pushing('Pushing secret');
    logger.file('File operation');
    logger.data('Data info');
    logger.lock('Secure operation');
    logger.fire('Conflict detected');
    logger.search('Searching');
    logger.tool('Tool message');
    logger.tip('Helpful tip');
    logger.rocket('Launching');

    expect(consoleLogSpy).toHaveBeenCalledTimes(10);
  });
});

