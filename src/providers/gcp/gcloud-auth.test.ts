import { exec, spawn } from 'child_process';
import { checkGcloudAvailable, getGcloudToken, getGcloudConfig } from './gcloud-auth';

jest.mock('child_process');
jest.mock('../../utils/logger');

const mockedExec = exec as jest.MockedFunction<typeof exec>;
const mockedSpawn = spawn as jest.MockedFunction<typeof spawn>;

describe('gcloud-auth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('checkGcloudAvailable', () => {
    it('should return true when gcloud is available', async () => {
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(null, { stdout: '/usr/local/bin/gcloud' });
      }) as any);

      const result = await checkGcloudAvailable();
      expect(result).toBe(true);
    });

    it('should return false and log installation instructions when gcloud is not available', async () => {
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(new Error('Command not found'));
      }) as any);

      const result = await checkGcloudAvailable();
      expect(result).toBe(false);
      expect(console.log).toHaveBeenCalled();
    });
  });

  describe('getGcloudToken', () => {
    it('should return access token when authenticated', async () => {
      const mockToken = 'mock-access-token-123';
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        if (cmd.includes('print-access-token')) {
          callback(null, { stdout: `${mockToken}\n` });
        }
      }) as any);

      const token = await getGcloudToken();
      expect(token).toBe(mockToken);
    });

    it('should trim whitespace from token', async () => {
      const mockToken = 'mock-token';
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(null, { stdout: `  ${mockToken}  \n` });
      }) as any);

      const token = await getGcloudToken();
      expect(token).toBe(mockToken);
    });

    it('should handle authentication failure', async () => {
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(new Error('Not authenticated'));
      }) as any);

      const mockProcess = {
        on: jest.fn((event: string, handler: any) => {
          if (event === 'close') {
            handler(1);
          }
        }),
      };
      mockedSpawn.mockReturnValue(mockProcess as any);

      await expect(getGcloudToken()).rejects.toThrow();
    });
  });

  describe('getGcloudConfig', () => {
    it('should return account and project from gcloud config', async () => {
      const mockConfig = {
        core: {
          account: 'test@example.com',
          project: 'test-project',
        },
      };

      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(null, { stdout: JSON.stringify(mockConfig) });
      }) as any);

      const config = await getGcloudConfig();
      expect(config).toEqual({
        account: 'test@example.com',
        project: 'test-project',
      });
    });

    it('should throw error when config is not available', async () => {
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(new Error('Config not found'));
      }) as any);

      await expect(getGcloudConfig()).rejects.toThrow(
        'Failed to get gcloud configuration'
      );
    });

    it('should handle malformed JSON', async () => {
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(null, { stdout: 'invalid-json' });
      }) as any);

      await expect(getGcloudConfig()).rejects.toThrow();
    });
  });
});

