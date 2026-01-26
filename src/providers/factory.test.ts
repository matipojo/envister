import { registerProvider, getProvider, listProviders } from './factory';
import { SecretProvider } from './types';

class MockProvider implements SecretProvider {
  readonly name = 'mock';

  async initialize(): Promise<void> {}
  async checkAvailability(): Promise<boolean> {
    return true;
  }
  async getConfig(): Promise<{ account: string; project: string }> {
    return { account: 'mock-account', project: 'mock-project' };
  }
  async pullSecret(): Promise<any> {
    return { name: 'mock', content: '', timestamp: 0 };
  }
  async pushSecret(): Promise<any> {
    return { name: 'mock', content: '', timestamp: 0 };
  }
  async listSecrets(): Promise<any[]> {
    return [];
  }
  async getSecretVersion(): Promise<any> {
    return { name: 'mock', content: '', timestamp: 0 };
  }
}

describe('Provider Factory', () => {
  describe('listProviders', () => {
    it('should list registered providers', () => {
      const providers = listProviders();

      expect(providers).toContain('gcp');
      expect(providers).toContain('aws');
    });

    it('should return at least two providers', () => {
      const providers = listProviders();

      expect(providers.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('getProvider', () => {
    it('should get GCP provider by name string', () => {
      const provider = getProvider('gcp');

      expect(provider.name).toBe('gcp');
    });

    it('should get AWS provider by name string', () => {
      const provider = getProvider('aws');

      expect(provider.name).toBe('aws');
    });

    it('should get provider by config object', () => {
      const provider = getProvider({ provider: 'gcp' });

      expect(provider.name).toBe('gcp');
    });

    it('should throw error for unknown provider', () => {
      expect(() => getProvider('unknown')).toThrow(
        'Provider "unknown" not found. Available providers: gcp, aws'
      );
    });

    it('should list available providers in error message', () => {
      try {
        getProvider('nonexistent');
        fail('Should have thrown error');
      } catch (error: any) {
        expect(error.message).toContain('Available providers:');
        expect(error.message).toContain('gcp');
        expect(error.message).toContain('aws');
      }
    });
  });

  describe('registerProvider', () => {
    afterEach(() => {
      const providers = listProviders();
      if (providers.includes('test-provider')) {
        providers.splice(providers.indexOf('test-provider'), 1);
      }
    });

    it('should register a new provider', () => {
      registerProvider('test-provider', () => new MockProvider());

      const providers = listProviders();
      expect(providers).toContain('test-provider');
    });

    it('should allow getting registered provider', () => {
      registerProvider('test-provider', () => new MockProvider());

      const provider = getProvider('test-provider');
      expect(provider.name).toBe('mock');
    });

    it('should create new instance on each call', () => {
      registerProvider('test-provider', () => new MockProvider());

      const provider1 = getProvider('test-provider');
      const provider2 = getProvider('test-provider');

      expect(provider1).not.toBe(provider2);
    });
  });

  describe('Provider Config', () => {
    it('should accept provider config with additional properties', () => {
      const config = {
        provider: 'gcp' as const,
        projectId: 'my-project',
        region: 'us-central1',
        customProperty: 'value',
      };

      const provider = getProvider(config);
      expect(provider.name).toBe('gcp');
    });
  });
});
