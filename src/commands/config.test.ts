jest.mock('../providers');

import { showConfig } from './config';
import { getProvider } from '../providers';

describe('showConfig', () => {
  let consoleLogSpy: jest.SpyInstance;
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    consoleErrorSpy.mockRestore();
    jest.clearAllMocks();
  });

  it('should display config when successful', async () => {
    const mockProvider = {
      name: 'gcp',
      initialize: jest.fn().mockResolvedValue(undefined),
      getConfig: jest.fn().mockResolvedValue({
        account: 'test@example.com',
        project: 'test-project',
      }),
    };
    (getProvider as jest.Mock).mockReturnValue(mockProvider);

    await showConfig('gcp');

    expect(consoleLogSpy).toHaveBeenCalledWith(
      expect.stringContaining('Current GCP configuration')
    );
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('test@example.com'));
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('test-project'));
  });

  it('should handle errors gracefully', async () => {
    const mockProvider = {
      name: 'gcp',
      initialize: jest.fn().mockRejectedValue(new Error('Config not found')),
    };
    (getProvider as jest.Mock).mockReturnValue(mockProvider);

    await showConfig('gcp');

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining('Error getting configuration')
    );
  });
});
