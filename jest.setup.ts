const mockClientInstance = {
  accessSecretVersion: jest.fn(),
  addSecretVersion: jest.fn(),
  listSecrets: jest.fn(),
};

const MockSecretManagerServiceClient = jest.fn().mockImplementation(() => mockClientInstance);

jest.mock('@google-cloud/secret-manager', () => ({
  SecretManagerServiceClient: MockSecretManagerServiceClient,
}));
