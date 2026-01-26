export interface SecretVersion {
  name: string;
  content: string;
  timestamp?: number;
}

export interface Secret {
  name: string;
  id: string;
  createTime?: Date;
}

export interface VersionMetadata {
  secretVersion: string;
  projectId: string;
  secretId: string;
  pullTimestamp: number;
  provider: string;
}

export interface SecretProvider {
  readonly name: string;
  
  initialize(): Promise<void>;
  
  checkAvailability(): Promise<boolean>;
  
  getConfig(): Promise<{ account: string; project: string }>;
  
  pullSecret(projectId: string, secretId: string): Promise<SecretVersion>;
  
  pushSecret(projectId: string, secretId: string, content: string): Promise<SecretVersion>;
  
  listSecrets(projectId: string): Promise<Secret[]>;
  
  getSecretVersion(projectId: string, secretId: string, version?: string): Promise<SecretVersion>;
}

export interface ProviderConfig {
  provider: 'gcp' | 'aws' | 'azure';
  projectId?: string;
  region?: string;
  [key: string]: any;
}

