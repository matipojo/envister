import * as Providers from './index';

describe('Providers Module Exports', () => {
  it('should export provider types', () => {
    expect(Providers).toHaveProperty('registerProvider');
    expect(Providers).toHaveProperty('getProvider');
    expect(Providers).toHaveProperty('listProviders');
  });

  it('should export provider classes', () => {
    expect(Providers).toHaveProperty('GcpSecretProvider');
    expect(Providers).toHaveProperty('AwsSecretProvider');
  });

  it('should create GCP provider instance', () => {
    const provider = new Providers.GcpSecretProvider();
    expect(provider.name).toBe('gcp');
  });

  it('should create AWS provider instance', () => {
    const provider = new Providers.AwsSecretProvider();
    expect(provider.name).toBe('aws');
  });

  it('should list both providers', () => {
    const providers = Providers.listProviders();
    expect(providers).toContain('gcp');
    expect(providers).toContain('aws');
    expect(providers.length).toBeGreaterThanOrEqual(2);
  });
});
