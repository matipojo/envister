jest.mock('../providers');
jest.mock('../services/version-tracker');
jest.mock('../utils/prompt');
jest.mock('../config', () => ({
  getConfigManager: jest.fn(() => ({
    updateSecretInfo: jest.fn().mockResolvedValue(undefined),
  })),
}));
jest.mock('fs', () => ({
  promises: {
    access: jest.fn(),
    readFile: jest.fn(),
    writeFile: jest.fn(),
  },
}));

import { pullSecret } from './pull';
import { saveVersionMetadata } from '../services/version-tracker';
import { promptConfirmation } from '../utils/prompt';
import { promises as fs } from 'fs';
import { getProvider } from '../providers';

describe('pullSecret', () => {
  let mockProvider: any;
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    mockProvider = {
      name: 'gcp',
      initialize: jest.fn().mockResolvedValue(undefined),
      pullSecret: jest.fn(),
    };
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    (getProvider as jest.Mock).mockReturnValue(mockProvider);
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    jest.clearAllMocks();
  });

  it('should pull secret to new file', async () => {
    const mockSecretVersion = {
      name: 'projects/test/secrets/test/versions/1',
      content: 'KEY=value',
      timestamp: Date.now(),
    };

    mockProvider.pullSecret.mockResolvedValue(mockSecretVersion);
    (fs.access as jest.Mock).mockRejectedValue(new Error('File not found'));
    (fs.writeFile as jest.Mock).mockResolvedValue(undefined);
    (saveVersionMetadata as jest.Mock).mockResolvedValue(undefined);

    const result = await pullSecret('test-project', 'test-secret', '.env', 'gcp');

    expect(result).toBe('KEY=value');
    expect(fs.writeFile).toHaveBeenCalledWith('.env', 'KEY=value', 'utf8');
    expect(saveVersionMetadata).toHaveBeenCalledWith(
      '.env',
      expect.objectContaining({
        secretVersion: 'projects/test/secrets/test/versions/1',
        projectId: 'test-project',
        secretId: 'test-secret',
      })
    );
  });

  it('should skip update when content is identical', async () => {
    const mockSecretVersion = {
      name: 'projects/test/secrets/test/versions/1',
      content: 'KEY=value',
      timestamp: Date.now(),
    };

    mockProvider.pullSecret.mockResolvedValue(mockSecretVersion);
    (fs.access as jest.Mock).mockResolvedValue(undefined);
    (fs.readFile as jest.Mock).mockResolvedValue('KEY=value');

    const result = await pullSecret('test-project', 'test-secret', '.env', 'gcp');

    expect(result).toBe('KEY=value');
    expect(fs.writeFile).not.toHaveBeenCalled();
  });

  it('should prompt for confirmation when file exists with different content', async () => {
    const mockSecretVersion = {
      name: 'projects/test/secrets/test/versions/1',
      content: 'KEY=new_value',
      timestamp: Date.now(),
    };

    mockProvider.pullSecret.mockResolvedValue(mockSecretVersion);
    (fs.access as jest.Mock).mockResolvedValue(undefined);
    (fs.readFile as jest.Mock).mockResolvedValue('KEY=old_value');
    (promptConfirmation as jest.Mock).mockResolvedValue(true);
    (fs.writeFile as jest.Mock).mockResolvedValue(undefined);
    (saveVersionMetadata as jest.Mock).mockResolvedValue(undefined);

    await pullSecret('test-project', 'test-secret', '.env', 'gcp');

    expect(promptConfirmation).toHaveBeenCalled();
    expect(fs.writeFile).toHaveBeenCalled();
  });

  it('should cancel operation when user declines confirmation', async () => {
    const mockSecretVersion = {
      name: 'projects/test/secrets/test/versions/1',
      content: 'KEY=new_value',
      timestamp: Date.now(),
    };

    mockProvider.pullSecret.mockResolvedValue(mockSecretVersion);
    (fs.access as jest.Mock).mockResolvedValue(undefined);
    (fs.readFile as jest.Mock).mockResolvedValue('KEY=old_value');
    (promptConfirmation as jest.Mock).mockResolvedValue(false);

    const result = await pullSecret('test-project', 'test-secret', '.env', 'gcp');

    expect(result).toBeNull();
    expect(fs.writeFile).not.toHaveBeenCalled();
  });

  it('should use default file name when not provided', async () => {
    const mockSecretVersion = {
      name: 'projects/test/secrets/test/versions/1',
      content: 'KEY=value',
      timestamp: Date.now(),
    };

    mockProvider.pullSecret.mockResolvedValue(mockSecretVersion);
    (fs.access as jest.Mock).mockRejectedValue(new Error('File not found'));
    (fs.writeFile as jest.Mock).mockResolvedValue(undefined);
    (saveVersionMetadata as jest.Mock).mockResolvedValue(undefined);

    await pullSecret('test-project', 'test-secret', '.env', 'gcp');

    expect(fs.writeFile).toHaveBeenCalledWith('.env', expect.any(String), 'utf8');
  });

  it('should throw error when pull fails', async () => {
    mockProvider.pullSecret.mockRejectedValue(new Error('Secret not found'));

    await expect(pullSecret('test-project', 'test-secret', '.env', 'gcp')).rejects.toThrow(
      'Secret not found'
    );
  });
});
