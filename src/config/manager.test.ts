import { ConfigManager } from './manager';
import { promises as fs } from 'fs';
import * as path from 'path';

jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn(),
    access: jest.fn(),
  },
}));

describe('ConfigManager', () => {
  let configManager: ConfigManager;
  const testDir = '/test/dir';

  beforeEach(() => {
    configManager = new ConfigManager(testDir);
    jest.clearAllMocks();
  });

  describe('load', () => {
    it('should load existing config', async () => {
      const mockConfig = {
        version: '1.0.0',
        provider: 'aws',
        projectId: 'my-app',
        region: 'us-east-1',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-02T00:00:00.000Z',
      };

      (fs.readFile as jest.Mock).mockResolvedValue(JSON.stringify(mockConfig));

      const config = await configManager.load();

      expect(config).toEqual(mockConfig);
      expect(fs.readFile).toHaveBeenCalledWith(path.join(testDir, '.envister.status.json'), 'utf8');
    });

    it('should return null when file does not exist', async () => {
      (fs.readFile as jest.Mock).mockRejectedValue(new Error('ENOENT'));

      const config = await configManager.load();

      expect(config).toBeNull();
    });

    it('should cache loaded config', async () => {
      const mockConfig = {
        version: '1.0.0',
        provider: 'aws',
        projectId: 'my-app',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      };

      (fs.readFile as jest.Mock).mockResolvedValue(JSON.stringify(mockConfig));

      await configManager.load();
      await configManager.load();

      expect(fs.readFile).toHaveBeenCalledTimes(1);
    });
  });

  describe('save', () => {
    it('should save config to file', async () => {
      const mockConfig = {
        version: '1.0.0',
        provider: 'gcp',
        projectId: 'my-project',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      };

      (fs.writeFile as jest.Mock).mockResolvedValue(undefined);

      await configManager.save(mockConfig);

      expect(fs.writeFile).toHaveBeenCalledWith(
        path.join(testDir, '.envister.status.json'),
        expect.stringContaining('"provider": "gcp"'),
        'utf8'
      );
    });

    it('should format JSON with proper indentation', async () => {
      const mockConfig = {
        version: '1.0.0',
        provider: 'aws',
        projectId: 'my-app',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      };

      (fs.writeFile as jest.Mock).mockResolvedValue(undefined);

      await configManager.save(mockConfig);

      const savedContent = (fs.writeFile as jest.Mock).mock.calls[0][1];
      expect(savedContent).toContain('\n');
      expect(savedContent).toContain('  ');
    });
  });

  describe('initialize', () => {
    beforeEach(() => {
      (fs.writeFile as jest.Mock).mockResolvedValue(undefined);
    });

    it('should create new config with required fields', async () => {
      const config = await configManager.initialize('aws', 'my-app');

      expect(config).toMatchObject({
        version: '1.0.0',
        provider: 'aws',
        projectId: 'my-app',
      });
      expect(config.createdAt).toBeDefined();
      expect(config.updatedAt).toBeDefined();
    });

    it('should include region when provided', async () => {
      const config = await configManager.initialize('aws', 'my-app', 'eu-west-1');

      expect(config.region).toBe('eu-west-1');
    });

    it('should save config to file', async () => {
      await configManager.initialize('gcp', 'my-project');

      expect(fs.writeFile).toHaveBeenCalled();
    });

    it('should set createdAt and updatedAt to same time', async () => {
      const config = await configManager.initialize('aws', 'my-app');

      expect(config.createdAt).toBe(config.updatedAt);
    });
  });

  describe('update', () => {
    beforeEach(() => {
      const mockConfig = {
        version: '1.0.0',
        provider: 'aws',
        projectId: 'my-app',
        region: 'us-east-1',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      };

      (fs.readFile as jest.Mock).mockResolvedValue(JSON.stringify(mockConfig));
      (fs.writeFile as jest.Mock).mockResolvedValue(undefined);
    });

    it('should update config fields', async () => {
      await configManager.update({ region: 'us-west-2' });

      const savedContent = (fs.writeFile as jest.Mock).mock.calls[0][1];
      const savedConfig = JSON.parse(savedContent);

      expect(savedConfig.region).toBe('us-west-2');
    });

    it('should update updatedAt timestamp', async () => {
      await configManager.update({ region: 'us-west-2' });

      const savedContent = (fs.writeFile as jest.Mock).mock.calls[0][1];
      const savedConfig = JSON.parse(savedContent);

      expect(savedConfig.updatedAt).not.toBe('2024-01-01T00:00:00.000Z');
      expect(savedConfig.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    });

    it('should preserve createdAt', async () => {
      await configManager.update({ region: 'us-west-2' });

      const savedContent = (fs.writeFile as jest.Mock).mock.calls[0][1];
      const savedConfig = JSON.parse(savedContent);

      expect(savedConfig.createdAt).toBe('2024-01-01T00:00:00.000Z');
    });

    it('should throw error when config does not exist', async () => {
      (fs.readFile as jest.Mock).mockRejectedValue(new Error('ENOENT'));

      await expect(configManager.update({ region: 'us-west-2' })).rejects.toThrow(
        'Status not initialized. Run envister init first.'
      );
    });
  });

  describe('exists', () => {
    it('should return true when config file exists', async () => {
      (fs.access as jest.Mock).mockResolvedValue(undefined);

      const exists = await configManager.exists();

      expect(exists).toBe(true);
    });

    it('should return false when config file does not exist', async () => {
      (fs.access as jest.Mock).mockRejectedValue(new Error('ENOENT'));

      const exists = await configManager.exists();

      expect(exists).toBe(false);
    });
  });

  describe('getConfigPath', () => {
    it('should return correct config path', () => {
      const configPath = configManager.getConfigPath();

      expect(configPath).toBe(path.join(testDir, '.envister.status.json'));
    });
  });
});
