import { SecretProvider, SecretVersion, Secret } from '../types';
import { checkGcloudAvailable, getGcloudConfig } from './gcloud-auth';
import {
  createGcpSecretsClient,
  accessGcpSecretVersion,
  addGcpSecretVersion,
  listGcpSecrets,
  getGcpSecretContent,
} from './secrets-client';

export class GcpSecretProvider implements SecretProvider {
  readonly name = 'gcp';

  async initialize(): Promise<void> {
    const isAvailable = await this.checkAvailability();
    if (!isAvailable) {
      throw new Error('GCP provider not available. Please install and configure gcloud CLI.');
    }
  }

  async checkAvailability(): Promise<boolean> {
    return checkGcloudAvailable();
  }

  async getConfig(): Promise<{ account: string; project: string }> {
    return getGcloudConfig();
  }

  async pullSecret(projectId: string, secretId: string): Promise<SecretVersion> {
    const client = await createGcpSecretsClient();
    const version = await accessGcpSecretVersion(client, projectId, secretId);
    const content = getGcpSecretContent(version);

    return {
      name: version.name,
      content,
      timestamp: Date.now(),
    };
  }

  async pushSecret(
    projectId: string,
    secretId: string,
    content: string
  ): Promise<SecretVersion> {
    const client = await createGcpSecretsClient();
    const version = await addGcpSecretVersion(client, projectId, secretId, content);

    return {
      name: version.name,
      content,
      timestamp: Date.now(),
    };
  }

  async listSecrets(projectId: string): Promise<Secret[]> {
    const client = await createGcpSecretsClient();
    const secrets = await listGcpSecrets(client, projectId);

    return secrets.map((secret) => ({
      name: secret.name?.split('/').pop() || 'Unknown',
      id: secret.name || '',
      createTime: secret.createTime?.seconds
        ? new Date(Number(secret.createTime.seconds) * 1000)
        : undefined,
    }));
  }

  async getSecretVersion(
    projectId: string,
    secretId: string,
    version = 'latest'
  ): Promise<SecretVersion> {
    const client = await createGcpSecretsClient();
    const versionData = await accessGcpSecretVersion(client, projectId, secretId, version);
    const content = getGcpSecretContent(versionData);

    return {
      name: versionData.name,
      content,
      timestamp: Date.now(),
    };
  }
}

