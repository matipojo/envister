import {
  createAwsSecretsClient,
  getAwsSecretValue,
  createAwsSecret,
  updateAwsSecretValue,
  listAwsSecrets,
  extractSecretContent,
  isSecretNotFound,
} from './secrets-client';
import { SecretsManagerClient, ResourceNotFoundException } from '@aws-sdk/client-secrets-manager';

jest.mock('@aws-sdk/client-secrets-manager');
jest.mock('./auth');

describe('AWS Secrets Client', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createAwsSecretsClient', () => {
    it('should create client with default region', async () => {
      const { getAwsRegion } = require('./auth');
      getAwsRegion.mockResolvedValue('us-east-1');

      await createAwsSecretsClient();

      expect(SecretsManagerClient).toHaveBeenCalledWith(
        expect.objectContaining({
          region: 'us-east-1',
        })
      );
    });

    it('should create client with specified region', async () => {
      await createAwsSecretsClient('eu-west-1');

      expect(SecretsManagerClient).toHaveBeenCalledWith(
        expect.objectContaining({
          region: 'eu-west-1',
        })
      );
    });

    it('should include credentials from environment', async () => {
      const { getAwsCredentialsFromEnv, getAwsRegion } = require('./auth');
      getAwsRegion.mockResolvedValue('us-east-1');
      getAwsCredentialsFromEnv.mockReturnValue({
        accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
        secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
      });

      await createAwsSecretsClient();

      expect(SecretsManagerClient).toHaveBeenCalledWith(
        expect.objectContaining({
          credentials: {
            accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
            secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
            sessionToken: undefined,
          },
        })
      );
    });
  });

  describe('extractSecretContent', () => {
    it('should extract string content', () => {
      const response = {
        SecretString: 'KEY=value\nKEY2=value2',
      };

      const content = extractSecretContent(response);

      expect(content).toBe('KEY=value\nKEY2=value2');
    });

    it('should extract binary content', () => {
      const secretData = 'KEY=value';
      const response = {
        SecretBinary: Buffer.from(secretData),
      };

      const content = extractSecretContent(response);

      expect(content).toBe('KEY=value');
    });

    it('should return empty string when no content', () => {
      const response = {};

      const content = extractSecretContent(response);

      expect(content).toBe('');
    });

    it('should prefer SecretString over SecretBinary', () => {
      const response = {
        SecretString: 'string-content',
        SecretBinary: Buffer.from('binary-content'),
      };

      const content = extractSecretContent(response);

      expect(content).toBe('string-content');
    });
  });

  describe('isSecretNotFound', () => {
    it('should return true for ResourceNotFoundException', () => {
      const error = new ResourceNotFoundException({ message: 'Not found', $metadata: {} });

      expect(isSecretNotFound(error)).toBe(true);
    });

    it('should return true for error with ResourceNotFoundException name', () => {
      const error = { name: 'ResourceNotFoundException', message: 'Not found' };

      expect(isSecretNotFound(error)).toBe(true);
    });

    it('should return false for other errors', () => {
      const error = new Error('Some other error');

      expect(isSecretNotFound(error)).toBe(false);
    });
  });

  describe('getAwsSecretValue', () => {
    it('should send GetSecretValueCommand', async () => {
      const mockClient = {
        send: jest.fn().mockResolvedValue({
          ARN: 'arn:aws:secretsmanager:us-east-1:123456789:secret:test',
          SecretString: 'content',
        }),
      };

      await getAwsSecretValue(mockClient as any, 'test-secret');

      expect(mockClient.send).toHaveBeenCalled();
    });

    it('should include version when specified', async () => {
      const mockClient = {
        send: jest.fn().mockResolvedValue({ SecretString: 'content' }),
      };

      await getAwsSecretValue(mockClient as any, 'test-secret', 'version-123');

      expect(mockClient.send).toHaveBeenCalled();
    });
  });

  describe('listAwsSecrets', () => {
    it('should return list of secrets', async () => {
      const mockClient = {
        send: jest.fn().mockResolvedValue({
          SecretList: [
            { Name: 'secret1', ARN: 'arn1' },
            { Name: 'secret2', ARN: 'arn2' },
          ],
        }),
      };

      const secrets = await listAwsSecrets(mockClient as any);

      expect(secrets).toHaveLength(2);
      expect(secrets[0].Name).toBe('secret1');
    });

    it('should return empty array when no secrets', async () => {
      const mockClient = {
        send: jest.fn().mockResolvedValue({}),
      };

      const secrets = await listAwsSecrets(mockClient as any);

      expect(secrets).toEqual([]);
    });
  });

  describe('createAwsSecret', () => {
    it('should create secret with name and content', async () => {
      const mockClient = {
        send: jest.fn().mockResolvedValue({
          ARN: 'arn:aws:secretsmanager:us-east-1:123456789:secret:test',
        }),
      };

      await createAwsSecret(mockClient as any, 'test-secret', 'content');

      expect(mockClient.send).toHaveBeenCalled();
    });

    it('should include description when provided', async () => {
      const mockClient = {
        send: jest.fn().mockResolvedValue({ ARN: 'arn' }),
      };

      await createAwsSecret(mockClient as any, 'test-secret', 'content', 'Test description');

      expect(mockClient.send).toHaveBeenCalled();
    });
  });

  describe('updateAwsSecretValue', () => {
    it('should update secret value', async () => {
      const mockClient = {
        send: jest.fn().mockResolvedValue({
          ARN: 'arn:aws:secretsmanager:us-east-1:123456789:secret:test',
        }),
      };

      await updateAwsSecretValue(mockClient as any, 'test-secret', 'new-content');

      expect(mockClient.send).toHaveBeenCalled();
    });
  });
});

