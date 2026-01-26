import { SecretProvider, SecretVersion, Secret } from '../types';
import {
  checkAwsCliAvailable,
  checkAwsAuthentication,
  getAwsConfig,
  getAwsRegion,
} from './auth';
import {
  createAwsSecretsClient,
  getAwsSecretValue,
  createAwsSecret,
  updateAwsSecretValue,
  listAwsSecrets,
  describeAwsSecret,
  extractSecretContent,
  isSecretNotFound,
} from './secrets-client';

export class AwsSecretProvider implements SecretProvider {
  readonly name = 'aws';
  private region?: string;

  async initialize(): Promise<void> {
    const isCliAvailable = await checkAwsCliAvailable();
    if (!isCliAvailable) {
      throw new Error(
        'AWS provider not available. Please install and configure AWS CLI, or set AWS credentials in environment variables.'
      );
    }

    const isAuthenticated = await checkAwsAuthentication();
    if (!isAuthenticated) {
      throw new Error(
        'AWS authentication failed. Please configure AWS CLI with "aws configure" or set environment variables.'
      );
    }

    this.region = await getAwsRegion();
  }

  async checkAvailability(): Promise<boolean> {
    const isCliAvailable = await checkAwsCliAvailable();
    if (!isCliAvailable) {
      return false;
    }

    return await checkAwsAuthentication();
  }

  async getConfig(): Promise<{ account: string; project: string }> {
    const config = await getAwsConfig();
    return {
      account: config.account,
      project: config.region,
    };
  }

  async pullSecret(projectId: string, secretId: string): Promise<SecretVersion> {
    const client = await createAwsSecretsClient(this.region);
    const secretName = this.buildSecretName(projectId, secretId);

    try {
      const response = await getAwsSecretValue(client, secretName);
      const content = extractSecretContent(response);

      return {
        name: response.ARN || secretName,
        content,
        timestamp: response.CreatedDate?.getTime() || Date.now(),
      };
    } catch (error) {
      if (isSecretNotFound(error)) {
        throw new Error(
          `Secret "${secretId}" not found in region "${this.region}". Available secrets can be listed with: envister list ${projectId}`
        );
      }
      throw error;
    }
  }

  async pushSecret(
    projectId: string,
    secretId: string,
    content: string
  ): Promise<SecretVersion> {
    const client = await createAwsSecretsClient(this.region);
    const secretName = this.buildSecretName(projectId, secretId);

    try {
      await describeAwsSecret(client, secretName);
      
      const response = await updateAwsSecretValue(client, secretName, content);

      return {
        name: response.ARN || secretName,
        content,
        timestamp: Date.now(),
      };
    } catch (error) {
      if (isSecretNotFound(error)) {
        const response = await createAwsSecret(
          client,
          secretName,
          content,
          `Environment secrets for ${projectId}`
        );

        return {
          name: response.ARN || secretName,
          content,
          timestamp: Date.now(),
        };
      }
      throw error;
    }
  }

  async listSecrets(projectId: string): Promise<Secret[]> {
    const client = await createAwsSecretsClient(this.region);
    const secrets = await listAwsSecrets(client);

    const prefix = `${projectId}/`;
    const filteredSecrets = secrets.filter((secret) => secret.Name?.startsWith(prefix));

    return filteredSecrets.map((secret) => ({
      name: secret.Name?.replace(prefix, '') || 'Unknown',
      id: secret.ARN || secret.Name || '',
      createTime: secret.CreatedDate ? new Date(secret.CreatedDate) : undefined,
    }));
  }

  async getSecretVersion(
    projectId: string,
    secretId: string,
    version?: string
  ): Promise<SecretVersion> {
    const client = await createAwsSecretsClient(this.region);
    const secretName = this.buildSecretName(projectId, secretId);

    try {
      const response = await getAwsSecretValue(client, secretName, version);
      const content = extractSecretContent(response);

      return {
        name: response.ARN || secretName,
        content,
        timestamp: response.CreatedDate?.getTime() || Date.now(),
      };
    } catch (error) {
      if (isSecretNotFound(error)) {
        throw new Error(`Secret "${secretId}" not found in region "${this.region}"`);
      }
      throw error;
    }
  }

  private buildSecretName(projectId: string, secretId: string): string {
    return `${projectId}/${secretId}`;
  }
}
