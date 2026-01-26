import {
  checkAwsCliAvailable,
  checkAwsAuthentication,
  getAwsConfig,
  getAwsRegion,
  getAwsCredentialsFromEnv,
} from './auth';
import { exec } from 'child_process';

jest.mock('child_process');
jest.mock('../../utils/logger');

const mockedExec = exec as jest.MockedFunction<typeof exec>;

describe('AWS Auth', () => {
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
  });

  describe('checkAwsCliAvailable', () => {
    it('should return true when AWS CLI is available', async () => {
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(null, { stdout: '/usr/local/bin/aws' });
      }) as any);

      const result = await checkAwsCliAvailable();

      expect(result).toBe(true);
    });

    it('should return false and show install instructions when AWS CLI is not available', async () => {
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(new Error('command not found'));
      }) as any);

      const result = await checkAwsCliAvailable();

      expect(result).toBe(false);
      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Install AWS CLI'));
    });
  });

  describe('checkAwsAuthentication', () => {
    it('should return true when authenticated', async () => {
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(null, { stdout: '{"Account": "123456789"}' });
      }) as any);

      const result = await checkAwsAuthentication();

      expect(result).toBe(true);
    });

    it('should return false when not authenticated', async () => {
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(new Error('Unable to locate credentials'));
      }) as any);

      const result = await checkAwsAuthentication();

      expect(result).toBe(false);
      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Configure AWS CLI'));
    });
  });

  describe('getAwsConfig', () => {
    it('should return AWS config', async () => {
      let callCount = 0;
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callCount++;
        if (callCount === 1) {
          callback(null, {
            stdout: JSON.stringify({
              Account: '123456789',
              Arn: 'arn:aws:iam::123456789:user/test',
            }),
          });
        } else {
          callback(null, { stdout: 'us-west-2\n' });
        }
      }) as any);

      const config = await getAwsConfig();

      expect(config).toEqual({
        account: '123456789',
        region: 'us-west-2',
        profile: undefined,
      });
    });

    it('should use default region when not configured', async () => {
      let callCount = 0;
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callCount++;
        if (callCount === 1) {
          callback(null, { stdout: JSON.stringify({ Account: '123456789' }) });
        } else {
          callback(null, { stdout: 'us-east-1\n' });
        }
      }) as any);

      const config = await getAwsConfig();

      expect(config.region).toBe('us-east-1');
    });

    it('should throw error when config cannot be retrieved', async () => {
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(new Error('AWS CLI not configured'));
      }) as any);

      await expect(getAwsConfig()).rejects.toThrow('Failed to get AWS configuration');
    });
  });

  describe('getAwsRegion', () => {
    beforeEach(() => {
      delete process.env.AWS_DEFAULT_REGION;
      delete process.env.AWS_REGION;
    });

    it('should return region from AWS CLI', async () => {
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(null, { stdout: 'eu-west-1\n' });
      }) as any);

      const region = await getAwsRegion();

      expect(region).toBe('eu-west-1');
    });

    it('should return default region when CLI fails', async () => {
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(new Error('Not configured'));
      }) as any);

      const region = await getAwsRegion();

      expect(region).toBe('us-east-1');
    });

    it('should prefer AWS_DEFAULT_REGION env variable', async () => {
      process.env.AWS_DEFAULT_REGION = 'ap-southeast-1';
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(new Error('Not configured'));
      }) as any);

      const region = await getAwsRegion();

      expect(region).toBe('ap-southeast-1');
    });

    it('should fallback to AWS_REGION env variable', async () => {
      process.env.AWS_REGION = 'ap-northeast-1';
      mockedExec.mockImplementation(((cmd: string, callback: any) => {
        callback(new Error('Not configured'));
      }) as any);

      const region = await getAwsRegion();

      expect(region).toBe('ap-northeast-1');
    });
  });

  describe('getAwsCredentialsFromEnv', () => {
    beforeEach(() => {
      delete process.env.AWS_ACCESS_KEY_ID;
      delete process.env.AWS_SECRET_ACCESS_KEY;
      delete process.env.AWS_SESSION_TOKEN;
      delete process.env.AWS_DEFAULT_REGION;
      delete process.env.AWS_REGION;
    });

    it('should return credentials from environment variables', () => {
      process.env.AWS_ACCESS_KEY_ID = 'AKIAIOSFODNN7EXAMPLE';
      process.env.AWS_SECRET_ACCESS_KEY = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY';
      process.env.AWS_DEFAULT_REGION = 'us-west-2';

      const credentials = getAwsCredentialsFromEnv();

      expect(credentials).toEqual({
        accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
        secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
        sessionToken: undefined,
        region: 'us-west-2',
      });
    });

    it('should include session token when present', () => {
      process.env.AWS_ACCESS_KEY_ID = 'AKIAIOSFODNN7EXAMPLE';
      process.env.AWS_SECRET_ACCESS_KEY = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY';
      process.env.AWS_SESSION_TOKEN = 'FwoGZXIvYXdzEBYaDExample';

      const credentials = getAwsCredentialsFromEnv();

      expect(credentials?.sessionToken).toBe('FwoGZXIvYXdzEBYaDExample');
    });

    it('should return null when credentials are not set', () => {
      const credentials = getAwsCredentialsFromEnv();

      expect(credentials).toBeNull();
    });

    it('should return null when only access key is set', () => {
      process.env.AWS_ACCESS_KEY_ID = 'AKIAIOSFODNN7EXAMPLE';

      const credentials = getAwsCredentialsFromEnv();

      expect(credentials).toBeNull();
    });

    it('should return null when only secret key is set', () => {
      process.env.AWS_SECRET_ACCESS_KEY = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY';

      const credentials = getAwsCredentialsFromEnv();

      expect(credentials).toBeNull();
    });
  });
});
