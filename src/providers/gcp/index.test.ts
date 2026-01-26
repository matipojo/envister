import { GcpSecretProvider } from './index';
import * as gcloudAuth from './gcloud-auth';
import * as secretsClient from './secrets-client';

jest.mock('./gcloud-auth');
jest.mock('./secrets-client');

describe('GcpSecretProvider', () => {
  let provider: GcpSecretProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    provider = new GcpSecretProvider();
  });

  describe('name', () => {
    it('should have name "gcp"', () => {
      expect(provider.name).toBe('gcp');
    });
  });

  describe('initialize', () => {
    it('should initialize when gcloud is available', async () => {
      jest.spyOn(gcloudAuth, 'checkGcloudAvailable').mockResolvedValue(true);

      await expect(provider.initialize()).resolves.not.toThrow();
    });

    it('should throw error when gcloud is not available', async () => {
      jest.spyOn(gcloudAuth, 'checkGcloudAvailable').mockResolvedValue(false);

      await expect(provider.initialize()).rejects.toThrow(
        'GCP provider not available. Please install and configure gcloud CLI.'
      );
    });
  });

  describe('checkAvailability', () => {
    it('should return true when gcloud is available', async () => {
      jest.spyOn(gcloudAuth, 'checkGcloudAvailable').mockResolvedValue(true);

      const result = await provider.checkAvailability();

      expect(result).toBe(true);
    });

    it('should return false when gcloud is not available', async () => {
      jest.spyOn(gcloudAuth, 'checkGcloudAvailable').mockResolvedValue(false);

      const result = await provider.checkAvailability();

      expect(result).toBe(false);
    });
  });

  describe('getConfig', () => {
    it('should return gcloud config', async () => {
      const mockConfig = { account: 'test@example.com', project: 'test-project' };
      jest.spyOn(gcloudAuth, 'getGcloudConfig').mockResolvedValue(mockConfig);

      const result = await provider.getConfig();

      expect(result).toEqual(mockConfig);
    });
  });

  describe('pullSecret', () => {
    it('should pull secret and return version with content', async () => {
      const mockClient = {} as any;
      const mockVersion = {
        name: 'projects/proj/secrets/sec/versions/1',
        payload: { data: Buffer.from('secret-content') },
      };

      jest.spyOn(secretsClient, 'createGcpSecretsClient').mockResolvedValue(mockClient);
      jest.spyOn(secretsClient, 'accessGcpSecretVersion').mockResolvedValue(mockVersion);
      jest.spyOn(secretsClient, 'getGcpSecretContent').mockReturnValue('secret-content');

      const result = await provider.pullSecret('proj', 'sec');

      expect(result.name).toBe(mockVersion.name);
      expect(result.content).toBe('secret-content');
      expect(result.timestamp).toBeDefined();
    });

    it('should use latest version by default', async () => {
      const mockClient = {} as any;
      jest.spyOn(secretsClient, 'createGcpSecretsClient').mockResolvedValue(mockClient);
      jest.spyOn(secretsClient, 'accessGcpSecretVersion').mockResolvedValue({} as any);
      jest.spyOn(secretsClient, 'getGcpSecretContent').mockReturnValue('');

      await provider.pullSecret('proj', 'sec');

      expect(secretsClient.accessGcpSecretVersion).toHaveBeenCalledWith(
        mockClient,
        'proj',
        'sec'
      );
    });
  });

  describe('pushSecret', () => {
    it('should push secret and return version', async () => {
      const mockClient = {} as any;
      const mockVersion = { name: 'projects/proj/secrets/sec/versions/2' };

      jest.spyOn(secretsClient, 'createGcpSecretsClient').mockResolvedValue(mockClient);
      jest.spyOn(secretsClient, 'addGcpSecretVersion').mockResolvedValue(mockVersion);

      const content = 'new-secret-content';
      const result = await provider.pushSecret('proj', 'sec', content);

      expect(result.name).toBe(mockVersion.name);
      expect(result.content).toBe(content);
      expect(result.timestamp).toBeDefined();
      expect(secretsClient.addGcpSecretVersion).toHaveBeenCalledWith(
        mockClient,
        'proj',
        'sec',
        content
      );
    });
  });

  describe('listSecrets', () => {
    it('should list secrets and format them', async () => {
      const mockClient = {} as any;
      const mockSecrets = [
        {
          name: 'projects/proj/secrets/secret1',
          createTime: { seconds: 1234567890 },
        },
        {
          name: 'projects/proj/secrets/secret2',
          createTime: { seconds: 1234567891 },
        },
      ];

      jest.spyOn(secretsClient, 'createGcpSecretsClient').mockResolvedValue(mockClient);
      jest.spyOn(secretsClient, 'listGcpSecrets').mockResolvedValue(mockSecrets as any);

      const result = await provider.listSecrets('proj');

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        name: 'secret1',
        id: 'projects/proj/secrets/secret1',
        createTime: new Date(1234567890 * 1000),
      });
      expect(result[1]).toEqual({
        name: 'secret2',
        id: 'projects/proj/secrets/secret2',
        createTime: new Date(1234567891 * 1000),
      });
    });

    it('should handle secrets without createTime', async () => {
      const mockClient = {} as any;
      const mockSecrets = [{ name: 'projects/proj/secrets/secret1' }];

      jest.spyOn(secretsClient, 'createGcpSecretsClient').mockResolvedValue(mockClient);
      jest.spyOn(secretsClient, 'listGcpSecrets').mockResolvedValue(mockSecrets as any);

      const result = await provider.listSecrets('proj');

      expect(result[0].createTime).toBeUndefined();
    });

    it('should handle secrets with missing name', async () => {
      const mockClient = {} as any;
      const mockSecrets = [{}];

      jest.spyOn(secretsClient, 'createGcpSecretsClient').mockResolvedValue(mockClient);
      jest.spyOn(secretsClient, 'listGcpSecrets').mockResolvedValue(mockSecrets as any);

      const result = await provider.listSecrets('proj');

      expect(result[0].name).toBe('Unknown');
      expect(result[0].id).toBe('');
    });
  });

  describe('getSecretVersion', () => {
    it('should get specific version', async () => {
      const mockClient = {} as any;
      const mockVersion = {
        name: 'projects/proj/secrets/sec/versions/3',
        payload: { data: Buffer.from('version-3-content') },
      };

      jest.spyOn(secretsClient, 'createGcpSecretsClient').mockResolvedValue(mockClient);
      jest.spyOn(secretsClient, 'accessGcpSecretVersion').mockResolvedValue(mockVersion);
      jest.spyOn(secretsClient, 'getGcpSecretContent').mockReturnValue('version-3-content');

      const result = await provider.getSecretVersion('proj', 'sec', '3');

      expect(result.name).toBe(mockVersion.name);
      expect(result.content).toBe('version-3-content');
      expect(secretsClient.accessGcpSecretVersion).toHaveBeenCalledWith(
        mockClient,
        'proj',
        'sec',
        '3'
      );
    });

    it('should default to "latest" version when not specified', async () => {
      const mockClient = {} as any;
      jest.spyOn(secretsClient, 'createGcpSecretsClient').mockResolvedValue(mockClient);
      jest.spyOn(secretsClient, 'accessGcpSecretVersion').mockResolvedValue({} as any);
      jest.spyOn(secretsClient, 'getGcpSecretContent').mockReturnValue('');

      await provider.getSecretVersion('proj', 'sec');

      expect(secretsClient.accessGcpSecretVersion).toHaveBeenCalledWith(
        mockClient,
        'proj',
        'sec',
        'latest'
      );
    });
  });
});

