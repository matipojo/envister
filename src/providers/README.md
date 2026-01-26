# Secret Providers

This folder contains implementations for different secret management providers.

## Architecture

Each provider must implement the `SecretProvider` interface defined in `types.ts`:

```typescript
interface SecretProvider {
  readonly name: string;
  
  initialize(): Promise<void>;
  checkAvailability(): Promise<boolean>;
  getConfig(): Promise<{ account: string; project: string }>;
  pullSecret(projectId: string, secretId: string): Promise<SecretVersion>;
  pushSecret(projectId: string, secretId: string, content: string): Promise<SecretVersion>;
  listSecrets(projectId: string): Promise<Secret[]>;
  getSecretVersion(projectId: string, secretId: string, version?: string): Promise<SecretVersion>;
}
```

## Supported Providers

### GCP (Google Cloud Platform)
- **Folder**: `gcp/`
- **Status**: ✅ Fully implemented
- **Authentication**: Uses `gcloud` CLI
- **Service**: Google Cloud Secret Manager

### AWS (Amazon Web Services)
- **Folder**: `aws/`
- **Status**: 🚧 Placeholder (not yet implemented)
- **Service**: AWS Secrets Manager

## Adding a New Provider

### 1. Create Provider Folder

Create a new folder under `src/providers/` with your provider name (e.g., `azure/`).

### 2. Implement the Provider Interface

Create an `index.ts` file that exports a class implementing `SecretProvider`:

```typescript
// src/providers/azure/index.ts
import { SecretProvider, SecretVersion, Secret } from '../types';

export class AzureSecretProvider implements SecretProvider {
  readonly name = 'azure';

  async initialize(): Promise<void> {
    // Initialize Azure client, check authentication, etc.
  }

  async checkAvailability(): Promise<boolean> {
    // Check if Azure CLI is installed and configured
    return false;
  }

  async getConfig(): Promise<{ account: string; project: string }> {
    // Return Azure account/subscription info
    throw new Error('Azure provider not yet implemented');
  }

  async pullSecret(projectId: string, secretId: string): Promise<SecretVersion> {
    // Fetch secret from Azure Key Vault
    throw new Error('Azure provider not yet implemented');
  }

  async pushSecret(
    projectId: string,
    secretId: string,
    content: string
  ): Promise<SecretVersion> {
    // Push secret to Azure Key Vault
    throw new Error('Azure provider not yet implemented');
  }

  async listSecrets(projectId: string): Promise<Secret[]> {
    // List all secrets in the vault
    throw new Error('Azure provider not yet implemented');
  }

  async getSecretVersion(
    projectId: string,
    secretId: string,
    version?: string
  ): Promise<SecretVersion> {
    // Get specific version of a secret
    throw new Error('Azure provider not yet implemented');
  }
}
```

### 3. Register the Provider

Add your provider to `factory.ts`:

```typescript
import { AzureSecretProvider } from './azure';

// At the bottom of factory.ts
registerProvider('azure', () => new AzureSecretProvider());
```

### 4. Export from Index

Update `src/providers/index.ts`:

```typescript
export { AzureSecretProvider } from './azure';
```

### 5. Add Tests

Create test files following the pattern:
- `azure/index.test.ts` - Main provider tests
- `azure/auth.test.ts` - Authentication tests (if applicable)
- `azure/client.test.ts` - Client wrapper tests (if applicable)

### 6. Update Types (if needed)

If your provider requires additional configuration, update `ProviderConfig` in `types.ts`:

```typescript
export interface ProviderConfig {
  provider: 'gcp' | 'aws' | 'azure';  // Add your provider here
  projectId?: string;
  region?: string;
  vaultName?: string;  // Azure-specific
  [key: string]: any;
}
```

## Provider Structure Example

```
providers/
├── types.ts              # Common interfaces
├── factory.ts            # Provider registry
├── index.ts              # Main exports
├── README.md             # This file
├── gcp/                  # GCP implementation
│   ├── index.ts          # GCP provider class
│   ├── gcloud-auth.ts    # Authentication logic
│   └── secrets-client.ts # GCP API client wrapper
├── aws/                  # AWS implementation (placeholder)
│   └── index.ts          # AWS provider class
└── azure/                # Your new provider
    ├── index.ts          # Azure provider class
    ├── auth.ts           # Azure authentication
    └── client.ts         # Azure API client
```

## Best Practices

1. **Separation of Concerns**: Keep authentication, API client, and provider logic separate
2. **Error Handling**: Provide clear error messages with actionable suggestions
3. **Configuration**: Use environment variables or config files for provider-specific settings
4. **Testing**: Mock external API calls, test error scenarios
5. **Documentation**: Document provider-specific setup requirements
6. **Dependencies**: Add provider-specific dependencies only as optionalDependencies in package.json

## Testing Your Provider

```bash
# Run all tests
npm test

# Run provider-specific tests
npm test -- providers/azure

# Test specific functionality
npm test -- --testNamePattern="Azure.*pullSecret"
```

## Provider Lifecycle

1. **Registration** - Provider is registered in factory.ts
2. **Instantiation** - `getProvider()` creates instance
3. **Initialization** - `initialize()` checks prerequisites
4. **Operations** - Provider methods are called as needed
5. **Cleanup** - No explicit cleanup; Node.js handles it

## Common Patterns

### Authentication
```typescript
async initialize(): Promise<void> {
  const isAvailable = await this.checkAvailability();
  if (!isAvailable) {
    throw new Error('Provider CLI not found. Install with: ...');
  }
}
```

### Error Handling
```typescript
try {
  // Operation
} catch (error) {
  if (error.code === 'NOT_FOUND') {
    throw new Error(`Secret "${secretId}" not found in project "${projectId}"`);
  }
  throw error;
}
```

### Version Management
```typescript
async getSecretVersion(
  projectId: string,
  secretId: string,
  version = 'latest'
): Promise<SecretVersion> {
  // Handle both version numbers and "latest" keyword
  const versionToFetch = version === 'latest' ? 'current' : version;
  // ... fetch logic
}
```

## Questions?

For questions or help adding a new provider, please open an issue on GitHub.

