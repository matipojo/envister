import { AwsSecretProvider } from './index';

jest.mock('./auth');
jest.mock('./secrets-client');

describe('AwsSecretProvider', () => {
  let provider: AwsSecretProvider;
  let mockAuth: any;
  let mockClient: any;

  beforeEach(() => {
    provider = new AwsSecretProvider();
    mockAuth = require('./auth');
    mockClient = require('./secrets-client');

    mockAuth.checkAwsCliAvailable.mockResolvedValue(true);
    mockAuth.checkAwsAuthentication.mockResolvedValue(true);
    mockAuth.getAwsRegion.mockResolvedValue('us-east-1');
    mockClient.createAwsSecretsClient.mockResolvedValue({});
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('initialize', () => {
    it('should initialize successfully when CLI is available and authenticated', async () => {
      await expect(provider.initialize()).resolves.not.toThrow();

      expect(mockAuth.checkAwsCliAvailable).toHaveBeenCalled();
      expect(mockAuth.checkAwsAuthentication).toHaveBeenCalled();
    });

    it('should throw error when CLI is not available', async () => {
      mockAuth.checkAwsCliAvailable.mockResolvedValue(false);

      await expect(provider.initialize()).rejects.toThrow('AWS provider not available');
    });

    it('should throw error when not authenticated', async () => {
      mockAuth.checkAwsAuthentication.mockResolvedValue(false);

      await expect(provider.initialize()).rejects.toThrow('AWS authentication failed');
    });
  });

  describe('checkAvailability', () => {
    it('should return true when CLI is available and authenticated', async () => {
      const result = await provider.checkAvailability();

      expect(result).toBe(true);
    });

    it('should return false when CLI is not available', async () => {
      mockAuth.checkAwsCliAvailable.mockResolvedValue(false);

      const result = await provider.checkAvailability();

      expect(result).toBe(false);
    });

    it('should return false when not authenticated', async () => {
      mockAuth.checkAwsAuthentication.mockResolvedValue(false);

      const result = await provider.checkAvailability();

      expect(result).toBe(false);
    });
  });

  describe('getConfig', () => {
    it('should return AWS config', async () => {
      mockAuth.getAwsConfig.mockResolvedValue({
        account: '123456789',
        region: 'us-west-2',
      });

      const config = await provider.getConfig();

      expect(config).toEqual({
        account: '123456789',
        project: 'us-west-2',
      });
    });
  });

  describe('pullSecret', () => {
    it('should pull secret successfully', async () => {
      mockClient.getAwsSecretValue.mockResolvedValue({
        ARN: 'arn:aws:secretsmanager:us-east-1:123456789:secret:test-project/test-secret',
        SecretString: 'KEY=value',
        CreatedDate: new Date('2024-01-01'),
      });
      mockClient.extractSecretContent.mockReturnValue('KEY=value');

      const result = await provider.pullSecret('test-project', 'test-secret');

      expect(result).toEqual({
        name: 'arn:aws:secretsmanager:us-east-1:123456789:secret:test-project/test-secret',
        content: 'KEY=value',
        timestamp: new Date('2024-01-01').getTime(),
      });
      expect(mockClient.getAwsSecretValue).toHaveBeenCalledWith(
        {},
        'test-project/test-secret'
      );
    });

    it('should throw helpful error when secret not found', async () => {
      const notFoundError = {
        name: 'ResourceNotFoundException',
        message: 'Secret not found',
      };
      mockClient.getAwsSecretValue.mockRejectedValue(notFoundError);
      mockClient.isSecretNotFound.mockReturnValue(true);

      await expect(provider.pullSecret('test-project', 'missing-secret')).rejects.toThrow(
        'Secret "missing-secret" not found'
      );
    });
  });

  describe('pushSecret', () => {
    it('should update existing secret', async () => {
      mockClient.describeAwsSecret.mockResolvedValue({ ARN: 'arn:test' });
      mockClient.updateAwsSecretValue.mockResolvedValue({
        ARN: 'arn:aws:secretsmanager:us-east-1:123456789:secret:test-project/test-secret',
      });

      const result = await provider.pushSecret('test-project', 'test-secret', 'KEY=new-value');

      expect(result).toEqual({
        name: 'arn:aws:secretsmanager:us-east-1:123456789:secret:test-project/test-secret',
        content: 'KEY=new-value',
        timestamp: expect.any(Number),
      });
      expect(mockClient.updateAwsSecretValue).toHaveBeenCalledWith(
        {},
        'test-project/test-secret',
        'KEY=new-value'
      );
    });

    it('should create new secret when it does not exist', async () => {
      const notFoundError = {
        name: 'ResourceNotFoundException',
        message: 'Secret not found',
      };
      mockClient.describeAwsSecret.mockRejectedValue(notFoundError);
      mockClient.isSecretNotFound.mockReturnValue(true);
      mockClient.createAwsSecret.mockResolvedValue({
        ARN: 'arn:aws:secretsmanager:us-east-1:123456789:secret:test-project/new-secret',
      });

      const result = await provider.pushSecret('test-project', 'new-secret', 'KEY=value');

      expect(result).toEqual({
        name: 'arn:aws:secretsmanager:us-east-1:123456789:secret:test-project/new-secret',
        content: 'KEY=value',
        timestamp: expect.any(Number),
      });
      expect(mockClient.createAwsSecret).toHaveBeenCalledWith(
        {},
        'test-project/new-secret',
        'KEY=value',
        'Environment secrets for test-project'
      );
    });
  });

  describe('listSecrets', () => {
    it('should list secrets with project prefix', async () => {
      mockClient.listAwsSecrets.mockResolvedValue([
        {
          Name: 'test-project/secret1',
          ARN: 'arn1',
          CreatedDate: new Date('2024-01-01'),
        },
        {
          Name: 'test-project/secret2',
          ARN: 'arn2',
          CreatedDate: new Date('2024-01-02'),
        },
        {
          Name: 'other-project/secret3',
          ARN: 'arn3',
        },
      ]);

      const result = await provider.listSecrets('test-project');

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        name: 'secret1',
        id: 'arn1',
        createTime: new Date('2024-01-01'),
      });
      expect(result[1]).toEqual({
        name: 'secret2',
        id: 'arn2',
        createTime: new Date('2024-01-02'),
      });
    });

    it('should return empty array when no matching secrets', async () => {
      mockClient.listAwsSecrets.mockResolvedValue([
        {
          Name: 'other-project/secret1',
          ARN: 'arn1',
        },
      ]);

      const result = await provider.listSecrets('test-project');

      expect(result).toEqual([]);
    });
  });

  describe('getSecretVersion', () => {
    it('should get specific version of secret', async () => {
      mockClient.getAwsSecretValue.mockResolvedValue({
        ARN: 'arn:test',
        SecretString: 'KEY=value',
        CreatedDate: new Date('2024-01-01'),
      });
      mockClient.extractSecretContent.mockReturnValue('KEY=value');

      const result = await provider.getSecretVersion(
        'test-project',
        'test-secret',
        'version-123'
      );

      expect(result).toEqual({
        name: 'arn:test',
        content: 'KEY=value',
        timestamp: new Date('2024-01-01').getTime(),
      });
      expect(mockClient.getAwsSecretValue).toHaveBeenCalledWith(
        {},
        'test-project/test-secret',
        'version-123'
      );
    });

    it('should throw error when version not found', async () => {
      const notFoundError = {
        name: 'ResourceNotFoundException',
        message: 'Secret not found',
      };
      mockClient.getAwsSecretValue.mockRejectedValue(notFoundError);
      mockClient.isSecretNotFound.mockReturnValue(true);

      await expect(
        provider.getSecretVersion('test-project', 'missing-secret', 'version-1')
      ).rejects.toThrow('Secret "missing-secret" not found');
    });
  });

  describe('name', () => {
    it('should return aws as provider name', () => {
      expect(provider.name).toBe('aws');
    });
  });
});
