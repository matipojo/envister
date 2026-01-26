jest.mock('../providers');
jest.mock('../services/version-tracker');
jest.mock('../services/conflict-resolver');
jest.mock('../utils/prompt');
jest.mock('fs', () => ({
  promises: {
    access: jest.fn(),
    readFile: jest.fn(),
  },
}));

import { pushSecret } from './push';
import { readVersionMetadata } from '../services/version-tracker';
import { detectConflict, handleConflict } from '../services/conflict-resolver';
import { promptConfirmation } from '../utils/prompt';
import { promises as fs } from 'fs';
import { getProvider } from '../providers';

describe('pushSecret', () => {
  let mockProvider: any;
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    mockProvider = {
      name: 'gcp',
      initialize: jest.fn().mockResolvedValue(undefined),
      pushSecret: jest.fn(),
      getSecretVersion: jest.fn(),
    };
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    (getProvider as jest.Mock).mockReturnValue(mockProvider);
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    jest.clearAllMocks();
  });

  it('should push secret successfully', async () => {
    const mockVersion = {
      name: 'projects/test/secrets/test/versions/2',
      content: 'KEY=value',
      timestamp: Date.now(),
    };

    (fs.access as jest.Mock).mockResolvedValue(undefined);
    (fs.readFile as jest.Mock).mockResolvedValue('KEY=value');
    mockProvider.getSecretVersion.mockRejectedValue({ code: 5 });
    (readVersionMetadata as jest.Mock).mockResolvedValue(null);
    (detectConflict as jest.Mock).mockResolvedValue({ hasConflict: false });
    mockProvider.pushSecret.mockResolvedValue(mockVersion);

    const result = await pushSecret('test-project', 'test-secret', '.env', 'gcp');

    expect(result).toEqual(mockVersion);
    expect(mockProvider.pushSecret).toHaveBeenCalledWith(
      'test-project',
      'test-secret',
      'KEY=value'
    );
  });

  it('should throw error when file does not exist', async () => {
    (fs.access as jest.Mock).mockRejectedValue(new Error('File not found'));

    await expect(pushSecret('test-project', 'test-secret', '.env', 'gcp')).rejects.toThrow(
      'File not found: .env'
    );
  });

  it('should skip update when content is identical', async () => {
    (fs.access as jest.Mock).mockResolvedValue(undefined);
    (fs.readFile as jest.Mock).mockResolvedValue('KEY=value');
    mockProvider.getSecretVersion.mockResolvedValue({
      name: 'projects/test/secrets/test/versions/1',
      content: 'KEY=value',
      timestamp: Date.now(),
    });
    (readVersionMetadata as jest.Mock).mockResolvedValue(null);
    (detectConflict as jest.Mock).mockResolvedValue({ hasConflict: false });

    const result = await pushSecret('test-project', 'test-secret', '.env', 'gcp');

    expect(result).toBeNull();
    expect(mockProvider.pushSecret).not.toHaveBeenCalled();
  });

  it('should prompt for confirmation when content differs', async () => {
    const mockVersion = {
      name: 'projects/test/secrets/test/versions/2',
      content: 'KEY=new_value',
      timestamp: Date.now(),
    };

    (fs.access as jest.Mock).mockResolvedValue(undefined);
    (fs.readFile as jest.Mock).mockResolvedValue('KEY=new_value');
    mockProvider.getSecretVersion.mockResolvedValue({
      name: 'projects/test/secrets/test/versions/1',
      content: 'KEY=old_value',
      timestamp: Date.now(),
    });
    (readVersionMetadata as jest.Mock).mockResolvedValue(null);
    (detectConflict as jest.Mock).mockResolvedValue({ hasConflict: false });
    (promptConfirmation as jest.Mock).mockResolvedValue(true);
    mockProvider.pushSecret.mockResolvedValue(mockVersion);

    await pushSecret('test-project', 'test-secret', '.env', 'gcp');

    expect(promptConfirmation).toHaveBeenCalled();
    expect(mockProvider.pushSecret).toHaveBeenCalled();
  });

  it('should cancel operation when user declines confirmation', async () => {
    (fs.access as jest.Mock).mockResolvedValue(undefined);
    (fs.readFile as jest.Mock).mockResolvedValue('KEY=new_value');
    mockProvider.getSecretVersion.mockResolvedValue({
      name: 'projects/test/secrets/test/versions/1',
      content: 'KEY=old_value',
      timestamp: Date.now(),
    });
    (readVersionMetadata as jest.Mock).mockResolvedValue(null);
    (detectConflict as jest.Mock).mockResolvedValue({ hasConflict: false });
    (promptConfirmation as jest.Mock).mockResolvedValue(false);

    const result = await pushSecret('test-project', 'test-secret', '.env', 'gcp');

    expect(result).toBeNull();
    expect(mockProvider.pushSecret).not.toHaveBeenCalled();
  });

  it('should handle conflicts and generate patch file', async () => {
    (fs.access as jest.Mock).mockResolvedValue(undefined);
    (fs.readFile as jest.Mock).mockResolvedValue('KEY=local_value');
    (readVersionMetadata as jest.Mock).mockResolvedValue({
      secretVersion: 'projects/test/secrets/test/versions/1',
      projectId: 'test',
      secretId: 'test',
      pullTimestamp: 123,
      provider: 'gcp',
    });
    (detectConflict as jest.Mock).mockResolvedValue({
      hasConflict: true,
      baseContent: 'KEY=base',
      remoteContent: 'KEY=remote',
      localContent: 'KEY=local',
      baseVersion: 'version/1',
      remoteVersion: 'version/2',
    });
    (handleConflict as jest.Mock).mockResolvedValue('.conflict-patch');

    const result = await pushSecret('test-project', 'test-secret', '.env', 'gcp');

    expect(result).toBeNull();
    expect(handleConflict).toHaveBeenCalled();
    expect(mockProvider.pushSecret).not.toHaveBeenCalled();
  });

  it('should use default file name when not provided', async () => {
    const mockVersion = {
      name: 'projects/test/secrets/test/versions/2',
      content: 'KEY=value',
      timestamp: Date.now(),
    };

    (fs.access as jest.Mock).mockResolvedValue(undefined);
    (fs.readFile as jest.Mock).mockResolvedValue('KEY=value');
    mockProvider.getSecretVersion.mockRejectedValue({ code: 5 });
    (readVersionMetadata as jest.Mock).mockResolvedValue(null);
    (detectConflict as jest.Mock).mockResolvedValue({ hasConflict: false });
    mockProvider.pushSecret.mockResolvedValue(mockVersion);

    await pushSecret('test-project', 'test-secret', '.env', 'gcp');

    expect(fs.readFile).toHaveBeenCalledWith('.env', 'utf8');
  });
});
