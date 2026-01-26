import { readVersionMetadata, saveVersionMetadata } from './version-tracker';
import { promises as fs } from 'fs';
import { VersionMetadata } from '../providers/types';

jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn(),
  },
}));

describe('readVersionMetadata', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should read and parse metadata file', async () => {
    const mockMetadata: VersionMetadata = {
      secretVersion: 'projects/test/secrets/test/versions/5',
      projectId: 'test-project',
      secretId: 'test-secret',
      pullTimestamp: 1234567890,
      provider: 'gcp',
    };

    (fs.readFile as jest.Mock).mockResolvedValue(JSON.stringify(mockMetadata));

    const result = await readVersionMetadata('.env');

    expect(result).toEqual(mockMetadata);
    expect(fs.readFile).toHaveBeenCalledWith('.env.envister-meta', 'utf8');
  });

  it('should return null when metadata file does not exist', async () => {
    (fs.readFile as jest.Mock).mockRejectedValue(new Error('ENOENT: file not found'));

    const result = await readVersionMetadata('.env');

    expect(result).toBeNull();
  });

  it('should return null when metadata file has invalid JSON', async () => {
    (fs.readFile as jest.Mock).mockResolvedValue('invalid json');

    const result = await readVersionMetadata('.env');

    expect(result).toBeNull();
  });

  it('should handle custom file names', async () => {
    const mockMetadata: VersionMetadata = {
      secretVersion: 'test-version',
      projectId: 'test',
      secretId: 'test',
      pullTimestamp: 123,
      provider: 'gcp',
    };

    (fs.readFile as jest.Mock).mockResolvedValue(JSON.stringify(mockMetadata));

    await readVersionMetadata('custom.env');

    expect(fs.readFile).toHaveBeenCalledWith('custom.env.envister-meta', 'utf8');
  });
});

describe('saveVersionMetadata', () => {
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    jest.clearAllMocks();
  });

  it('should save metadata to file', async () => {
    const metadata: VersionMetadata = {
      secretVersion: 'projects/test/secrets/test/versions/5',
      projectId: 'test-project',
      secretId: 'test-secret',
      pullTimestamp: 1234567890,
      provider: 'gcp',
    };

    (fs.writeFile as jest.Mock).mockResolvedValue(undefined);

    await saveVersionMetadata('.env', metadata);

    expect(fs.writeFile).toHaveBeenCalledWith(
      '.env.envister-meta',
      JSON.stringify(metadata, null, 2),
      'utf8'
    );
  });

  it('should handle custom file names', async () => {
    const metadata: VersionMetadata = {
      secretVersion: 'test',
      projectId: 'test',
      secretId: 'test',
      pullTimestamp: 123,
      provider: 'gcp',
    };

    (fs.writeFile as jest.Mock).mockResolvedValue(undefined);

    await saveVersionMetadata('custom.env', metadata);

    expect(fs.writeFile).toHaveBeenCalledWith(
      'custom.env.envister-meta',
      expect.any(String),
      'utf8'
    );
  });

  it('should log warning when save fails', async () => {
    const metadata: VersionMetadata = {
      secretVersion: 'test',
      projectId: 'test',
      secretId: 'test',
      pullTimestamp: 123,
      provider: 'gcp',
    };

    const error = new Error('Permission denied');
    (fs.writeFile as jest.Mock).mockRejectedValue(error);

    await saveVersionMetadata('.env', metadata);

    expect(consoleLogSpy).toHaveBeenCalledWith(
      expect.stringContaining('Warning: Could not save version metadata')
    );
  });

  it('should format JSON with proper indentation', async () => {
    const metadata: VersionMetadata = {
      secretVersion: 'test',
      projectId: 'test',
      secretId: 'test',
      pullTimestamp: 123,
      provider: 'gcp',
    };

    (fs.writeFile as jest.Mock).mockResolvedValue(undefined);

    await saveVersionMetadata('.env', metadata);

    const savedContent = (fs.writeFile as jest.Mock).mock.calls[0][1];
    expect(savedContent).toContain('\n');
    expect(savedContent).toContain('  ');
  });
});

