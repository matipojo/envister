import { SecretProvider, ProviderConfig } from './types';
import { GcpSecretProvider } from './gcp';
import { AwsSecretProvider } from './aws';

const providers = new Map<string, () => SecretProvider>();

export function registerProvider(name: string, factory: () => SecretProvider): void {
  providers.set(name, factory);
}

export function getProvider(config: ProviderConfig | string): SecretProvider {
  const providerName = typeof config === 'string' ? config : config.provider;

  const factory = providers.get(providerName);
  if (!factory) {
    throw new Error(
      `Provider "${providerName}" not found. Available providers: ${Array.from(providers.keys()).join(', ')}`
    );
  }

  return factory();
}

export function listProviders(): string[] {
  return Array.from(providers.keys());
}

registerProvider('gcp', () => new GcpSecretProvider());
registerProvider('aws', () => new AwsSecretProvider());

