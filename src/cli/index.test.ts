import { main } from './index';
import { pullSecret } from '../commands/pull';
import { pushSecret } from '../commands/push';
import { listSecretsCommand } from '../commands/list';
import { showConfig } from '../commands/config';
import { showHelp } from './help';
import { getConfigManager } from '../config/manager';
import { runInteractiveSetup, parseCliConfig, hasMinimalConfig } from '../config/setup';
import { resolveArgs } from './resolver';

jest.mock('../commands/pull');
jest.mock('../commands/push');
jest.mock('../commands/list');
jest.mock('../commands/config');
jest.mock('./help');
jest.mock('../config/manager');
jest.mock('../config/setup');
jest.mock('./resolver');

describe('CLI main', () => {
  let consoleErrorSpy: jest.SpyInstance;
  let consoleLogSpy: jest.SpyInstance;
  let processExitSpy: jest.SpyInstance;
  let mockConfigManager: any;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    processExitSpy = jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);

    mockConfigManager = {
      load: jest.fn(),
      initialize: jest.fn(),
      exists: jest.fn(),
      getStatusPath: jest.fn().mockReturnValue('/test/.envister.status.json'),
      getConfigPath: jest.fn().mockReturnValue('/test/.envister.status.json'),
    };

    (getConfigManager as jest.Mock).mockReturnValue(mockConfigManager);

    // Default resolveArgs mock
    (resolveArgs as jest.Mock).mockResolvedValue({
      config: {
        provider: 'aws',
        projectId: 'default-project',
        region: 'us-east-1',
      },
      command: 'pull',
      projectId: 'default-project',
      secretId: undefined,
      file: undefined,
    });

    // Default parseCliConfig mock
    (parseCliConfig as jest.Mock).mockImplementation((args: string[]) => {
      const config: { provider?: string; projectId?: string; region?: string } = {};
      const providerIndex = args.indexOf('--provider');
      if (providerIndex !== -1 && args[providerIndex + 1]) {
        config.provider = args[providerIndex + 1];
      }
      const projectIndex = args.indexOf('--project');
      if (projectIndex !== -1 && args[projectIndex + 1]) {
        config.projectId = args[projectIndex + 1];
      }
      const regionIndex = args.indexOf('--region');
      if (regionIndex !== -1 && args[regionIndex + 1]) {
        config.region = args[regionIndex + 1];
      }
      return config;
    });

    // Default hasMinimalConfig mock
    (hasMinimalConfig as jest.Mock).mockImplementation(
      (config: { provider?: string; projectId?: string }) => {
        return !!(config.provider && config.projectId);
      }
    );
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    consoleLogSpy.mockRestore();
    processExitSpy.mockRestore();
    jest.clearAllMocks();
  });

  describe('help command', () => {
    it('should show help when no args provided', async () => {
      await main([]);

      expect(showHelp).toHaveBeenCalled();
    });

    it('should show help when help command is provided', async () => {
      await main(['help']);

      expect(showHelp).toHaveBeenCalled();
    });
  });

  describe('init command', () => {
    it('should run interactive setup when no flags provided', async () => {
      (runInteractiveSetup as jest.Mock).mockResolvedValue({
        provider: 'aws',
        projectId: 'my-app',
        region: 'us-east-1',
      });

      await main(['init']);

      expect(runInteractiveSetup).toHaveBeenCalled();
      expect(mockConfigManager.initialize).toHaveBeenCalledWith('aws', 'my-app', 'us-east-1');
    });

    it('should skip interactive setup when flags provided', async () => {
      await main(['init', '--provider', 'gcp', '--project', 'my-project']);

      expect(runInteractiveSetup).not.toHaveBeenCalled();
      expect(mockConfigManager.initialize).toHaveBeenCalledWith('gcp', 'my-project', undefined);
    });
  });

  describe('pull command', () => {
    beforeEach(() => {
      (pullSecret as jest.Mock).mockResolvedValue('content');
    });

    it('should execute pull with config project ID', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'aws', projectId: 'default-project' },
        command: 'pull',
        projectId: 'default-project',
        secretId: 'my-secret',
        file: undefined,
      });

      await main(['pull', 'my-secret']);

      expect(pullSecret).toHaveBeenCalledWith('default-project', 'my-secret', undefined, 'aws');
    });

    it('should override project ID when provided', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'aws', projectId: 'other-project' },
        command: 'pull',
        projectId: 'other-project',
        secretId: 'my-secret',
        file: undefined,
      });

      await main(['pull', 'other-project', 'my-secret']);

      expect(pullSecret).toHaveBeenCalledWith('other-project', 'my-secret', undefined, 'aws');
    });

    it('should support output file', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'aws', projectId: 'my-project' },
        command: 'pull',
        projectId: 'my-project',
        secretId: 'my-secret',
        file: './custom.env',
      });

      await main(['pull', 'my-project', 'my-secret', './custom.env']);

      expect(pullSecret).toHaveBeenCalledWith('my-project', 'my-secret', './custom.env', 'aws');
    });

    it('should error when secret-id is missing', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'aws', projectId: 'default-project' },
        command: 'pull',
        projectId: 'default-project',
        secretId: undefined,
        file: undefined,
      });

      await main(['pull']);

      expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('Missing secret-id'));
      expect(processExitSpy).toHaveBeenCalledWith(1);
    });

    it('should call resolveArgs', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'aws', projectId: 'default-project' },
        command: 'pull',
        projectId: 'default-project',
        secretId: 'my-secret',
        file: undefined,
      });

      await main(['pull', 'my-secret']);

      expect(resolveArgs).toHaveBeenCalledWith(['pull', 'my-secret']);
    });
  });

  describe('push command', () => {
    beforeEach(() => {
      (pushSecret as jest.Mock).mockResolvedValue({ name: 'version' });
    });

    it('should execute push with config project ID', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'gcp', projectId: 'default-project' },
        command: 'push',
        projectId: 'default-project',
        secretId: 'my-secret',
        file: undefined,
      });

      await main(['push', 'my-secret']);

      expect(pushSecret).toHaveBeenCalledWith('default-project', 'my-secret', undefined, 'gcp');
    });

    it('should override project ID when provided', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'gcp', projectId: 'other-project' },
        command: 'push',
        projectId: 'other-project',
        secretId: 'my-secret',
        file: '.env',
      });

      await main(['push', 'other-project', 'my-secret', '.env']);

      expect(pushSecret).toHaveBeenCalledWith('other-project', 'my-secret', '.env', 'gcp');
    });
  });

  describe('list command', () => {
    beforeEach(() => {
      (listSecretsCommand as jest.Mock).mockResolvedValue(undefined);
    });

    it('should list with config project ID', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'aws', projectId: 'default-project' },
        command: 'list',
        projectId: 'default-project',
        secretId: undefined,
        file: undefined,
      });

      await main(['list']);

      expect(listSecretsCommand).toHaveBeenCalledWith('default-project', 'aws');
    });

    it('should override project ID when provided', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'aws', projectId: 'other-project' },
        command: 'list',
        projectId: 'other-project',
        secretId: undefined,
        file: undefined,
      });

      await main(['list', 'other-project']);

      expect(listSecretsCommand).toHaveBeenCalledWith('other-project', 'aws');
    });
  });

  describe('config command', () => {
    beforeEach(() => {
      (showConfig as jest.Mock).mockResolvedValue(undefined);
    });

    it('should show config', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'gcp', projectId: 'my-project' },
        command: 'config',
        projectId: 'my-project',
        secretId: undefined,
        file: undefined,
      });

      await main(['config']);

      expect(showConfig).toHaveBeenCalledWith('gcp');
    });
  });

  describe('flag parsing', () => {
    beforeEach(() => {
      (pullSecret as jest.Mock).mockResolvedValue('content');
    });

    it('should call resolveArgs with all args including flags', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'aws', projectId: 'my-app' },
        command: 'pull',
        projectId: 'my-app',
        secretId: 'my-secret',
        file: undefined,
      });

      await main(['pull', 'my-secret', '--provider', 'aws', '--project', 'my-app']);

      expect(resolveArgs).toHaveBeenCalledWith([
        'pull',
        'my-secret',
        '--provider',
        'aws',
        '--project',
        'my-app',
      ]);
    });

    it('should use resolved args for pull command', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'aws', projectId: 'my-app' },
        command: 'pull',
        projectId: 'my-app',
        secretId: 'my-secret',
        file: undefined,
      });

      await main(['pull', 'my-secret', '--provider', 'aws', '--project', 'my-app']);

      expect(pullSecret).toHaveBeenCalledWith('my-app', 'my-secret', undefined, 'aws');
    });
  });

  describe('error handling', () => {
    it('should handle unknown command', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'aws', projectId: 'my-project' },
        command: 'unknown',
        projectId: 'my-project',
        secretId: undefined,
        file: undefined,
      });

      await main(['unknown']);

      expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('Unknown command'));
      expect(processExitSpy).toHaveBeenCalledWith(1);
    });

    it('should handle command execution errors', async () => {
      (resolveArgs as jest.Mock).mockResolvedValue({
        config: { provider: 'aws', projectId: 'my-project' },
        command: 'pull',
        projectId: 'my-project',
        secretId: 'my-secret',
        file: undefined,
      });
      (pullSecret as jest.Mock).mockRejectedValue(new Error('Network error'));

      await main(['pull', 'my-secret']);

      expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('Operation failed'));
      expect(processExitSpy).toHaveBeenCalledWith(1);
    });
  });
});
