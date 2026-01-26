jest.mock('../providers');

import { listSecretsCommand } from './list';
import { getProvider } from '../providers';

describe('listSecretsCommand', () => {
  let consoleLogSpy: jest.SpyInstance;
  let mockProvider: any;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    mockProvider = {
      initialize: jest.fn().mockResolvedValue(undefined),
      listSecrets: jest.fn(),
    };
    (getProvider as jest.Mock).mockReturnValue(mockProvider);
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    jest.clearAllMocks();
  });

  it('should list secrets successfully', async () => {
    const mockSecrets = [
      {
        name: 'secret1',
        id: 'projects/test-project/secrets/secret1',
        createTime: new Date(1234567890 * 1000),
      },
      {
        name: 'secret2',
        id: 'projects/test-project/secrets/secret2',
        createTime: new Date(1234567891 * 1000),
      },
    ];

    mockProvider.listSecrets.mockResolvedValue(mockSecrets);

    await listSecretsCommand('test-project', 'gcp');

    expect(mockProvider.listSecrets).toHaveBeenCalledWith('test-project');
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Found 2 secrets'));
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('secret1'));
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('secret2'));
  });

  it('should handle empty secrets list', async () => {
    mockProvider.listSecrets.mockResolvedValue([]);

    await listSecretsCommand('test-project', 'gcp');

    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Found 0 secrets'));
  });

  it('should handle secrets without createTime', async () => {
    const mockSecrets = [
      {
        name: 'secret1',
        id: 'projects/test-project/secrets/secret1',
      },
    ];

    mockProvider.listSecrets.mockResolvedValue(mockSecrets);

    await listSecretsCommand('test-project', 'gcp');

    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Unknown'));
  });

  it('should throw error when listing fails', async () => {
    mockProvider.listSecrets.mockRejectedValue(new Error('Permission denied'));

    await expect(listSecretsCommand('test-project', 'gcp')).rejects.toThrow('Permission denied');
  });
});

