import { showHelp } from './help';

describe('showHelp', () => {
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
  });

  it('should display help text', () => {
    showHelp();

    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Envister'));
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('pull'));
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('push'));
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('list'));
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('config'));
  });

  it('should include examples', () => {
    showHelp();

    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('EXAMPLES'));
  });

  it('should include provider information', () => {
    showHelp();

    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('PROVIDERS'));
  });

  it('should include setup instructions', () => {
    showHelp();

    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('SETUP'));
  });
});

