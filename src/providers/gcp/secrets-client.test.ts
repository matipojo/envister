import { SecretManagerServiceClient } from '@google-cloud/secret-manager';
import {
  createGcpSecretsClient,
  accessGcpSecretVersion,
  addGcpSecretVersion,
  listGcpSecrets,
  getGcpSecretContent,
} from './secrets-client';
import * as gcloudAuth from './gcloud-auth';

jest.mock('@google-cloud/secret-manager');
jest.mock('./gcloud-auth');

const MockedSecretManagerServiceClient = SecretManagerServiceClient as jest.MockedClass<
  typeof SecretManagerServiceClient
>;

describe('secrets-client', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createGcpSecretsClient', () => {
    it('should create client with bearer token', async () => {
      const mockToken = 'mock-token-123';
      jest.spyOn(gcloudAuth, 'getGcloudToken').mockResolvedValue(mockToken);

      const client = await createGcpSecretsClient();

      expect(client).toBeDefined();
      expect(MockedSecretManagerServiceClient).toHaveBeenCalled();
    });

    it('should configure auth client with token', async () => {
      const mockToken = 'test-token';
      jest.spyOn(gcloudAuth, 'getGcloudToken').mockResolvedValue(mockToken);

      await createGcpSecretsClient();

      const constructorCall = MockedSecretManagerServiceClient.mock.calls[0]?.[0];
      expect(constructorCall).toBeDefined();
      const authClient = constructorCall!.authClient as any;
      const headers = await authClient.getRequestHeaders();

      expect(headers.authorization).toBe(`Bearer ${mockToken}`);
    });
  });

  describe('accessGcpSecretVersion', () => {
    it('should access secret version with default "latest"', async () => {
      const mockClient = {
        accessSecretVersion: jest.fn().mockResolvedValue([{ name: 'test', payload: {} }]),
      } as any;

      await accessGcpSecretVersion(mockClient, 'project-123', 'secret-456');

      expect(mockClient.accessSecretVersion).toHaveBeenCalledWith({
        name: 'projects/project-123/secrets/secret-456/versions/latest',
      });
    });

    it('should access specific secret version', async () => {
      const mockClient = {
        accessSecretVersion: jest.fn().mockResolvedValue([{ name: 'test', payload: {} }]),
      } as any;

      await accessGcpSecretVersion(mockClient, 'project-123', 'secret-456', '2');

      expect(mockClient.accessSecretVersion).toHaveBeenCalledWith({
        name: 'projects/project-123/secrets/secret-456/versions/2',
      });
    });

    it('should return version response', async () => {
      const mockVersion = { name: 'test-version', payload: { data: Buffer.from('test') } };
      const mockClient = {
        accessSecretVersion: jest.fn().mockResolvedValue([mockVersion]),
      } as any;

      const result = await accessGcpSecretVersion(mockClient, 'proj', 'secret');

      expect(result).toEqual(mockVersion);
    });
  });

  describe('addGcpSecretVersion', () => {
    it('should add new secret version', async () => {
      const mockVersion = { name: 'projects/proj/secrets/sec/versions/1' };
      const mockClient = {
        addSecretVersion: jest.fn().mockResolvedValue([mockVersion]),
      } as any;

      const content = 'secret-content';
      await addGcpSecretVersion(mockClient, 'proj', 'sec', content);

      expect(mockClient.addSecretVersion).toHaveBeenCalledWith({
        parent: 'projects/proj/secrets/sec',
        payload: {
          data: Buffer.from(content, 'utf8'),
        },
      });
    });

    it('should return added version', async () => {
      const mockVersion = { name: 'version-1' };
      const mockClient = {
        addSecretVersion: jest.fn().mockResolvedValue([mockVersion]),
      } as any;

      const result = await addGcpSecretVersion(mockClient, 'proj', 'sec', 'content');

      expect(result).toEqual(mockVersion);
    });

    it('should handle empty content', async () => {
      const mockClient = {
        addSecretVersion: jest.fn().mockResolvedValue([{}]),
      } as any;

      await addGcpSecretVersion(mockClient, 'proj', 'sec', '');

      expect(mockClient.addSecretVersion).toHaveBeenCalledWith({
        parent: 'projects/proj/secrets/sec',
        payload: {
          data: Buffer.from('', 'utf8'),
        },
      });
    });
  });

  describe('listGcpSecrets', () => {
    it('should list secrets for a project', async () => {
      const mockSecrets = [
        { name: 'projects/proj/secrets/secret1', createTime: { seconds: 1234567890 } },
        { name: 'projects/proj/secrets/secret2', createTime: { seconds: 1234567891 } },
      ];
      const mockClient = {
        listSecrets: jest.fn().mockResolvedValue([mockSecrets]),
      } as any;

      const result = await listGcpSecrets(mockClient, 'proj');

      expect(mockClient.listSecrets).toHaveBeenCalledWith({
        parent: 'projects/proj',
      });
      expect(result).toEqual(mockSecrets);
    });

    it('should return empty array when no secrets', async () => {
      const mockClient = {
        listSecrets: jest.fn().mockResolvedValue([[]]),
      } as any;

      const result = await listGcpSecrets(mockClient, 'proj');

      expect(result).toEqual([]);
    });
  });

  describe('getGcpSecretContent', () => {
    it('should extract content from version payload', () => {
      const content = 'secret-content';
      const version = {
        payload: {
          data: Buffer.from(content),
        },
      };

      const result = getGcpSecretContent(version);

      expect(result).toBe(content);
    });

    it('should return empty string when payload is missing', () => {
      const version = {};

      const result = getGcpSecretContent(version);

      expect(result).toBe('');
    });

    it('should return empty string when data is missing', () => {
      const version = {
        payload: {},
      };

      const result = getGcpSecretContent(version);

      expect(result).toBe('');
    });

    it('should handle buffer data correctly', () => {
      const version = {
        payload: {
          data: Buffer.from('test-data'),
        },
      };

      const result = getGcpSecretContent(version);

      expect(result).toBe('test-data');
    });
  });
});

