import {
  SecretsManagerClient,
  GetSecretValueCommand,
  CreateSecretCommand,
  PutSecretValueCommand,
  ListSecretsCommand,
  DescribeSecretCommand,
  ResourceNotFoundException,
} from '@aws-sdk/client-secrets-manager';
import { getAwsRegion, getAwsCredentialsFromEnv } from './auth';

export async function createAwsSecretsClient(region?: string): Promise<SecretsManagerClient> {
  const credentials = getAwsCredentialsFromEnv();
  const clientRegion = region || (await getAwsRegion());

  return new SecretsManagerClient({
    region: clientRegion,
    credentials: credentials
      ? {
          accessKeyId: credentials.accessKeyId,
          secretAccessKey: credentials.secretAccessKey,
          sessionToken: credentials.sessionToken,
        }
      : undefined,
  });
}

export async function getAwsSecretValue(
  client: SecretsManagerClient,
  secretId: string,
  versionId?: string
): Promise<any> {
  const command = new GetSecretValueCommand({
    SecretId: secretId,
    VersionId: versionId,
  });

  return await client.send(command);
}

export async function createAwsSecret(
  client: SecretsManagerClient,
  name: string,
  secretString: string,
  description?: string
): Promise<any> {
  const command = new CreateSecretCommand({
    Name: name,
    SecretString: secretString,
    Description: description || `Managed by Envister`,
  });

  return await client.send(command);
}

export async function updateAwsSecretValue(
  client: SecretsManagerClient,
  secretId: string,
  secretString: string
): Promise<any> {
  const command = new PutSecretValueCommand({
    SecretId: secretId,
    SecretString: secretString,
  });

  return await client.send(command);
}

export async function listAwsSecrets(client: SecretsManagerClient): Promise<any[]> {
  const command = new ListSecretsCommand({
    MaxResults: 100,
  });

  const response = await client.send(command);
  return response.SecretList || [];
}

export async function describeAwsSecret(
  client: SecretsManagerClient,
  secretId: string
): Promise<any> {
  const command = new DescribeSecretCommand({
    SecretId: secretId,
  });

  return await client.send(command);
}

export function extractSecretContent(response: any): string {
  if (response.SecretString) {
    return response.SecretString;
  }

  if (response.SecretBinary) {
    const buff = Buffer.from(response.SecretBinary);
    return buff.toString('utf-8');
  }

  return '';
}

export function isSecretNotFound(error: any): boolean {
  return error instanceof ResourceNotFoundException || error.name === 'ResourceNotFoundException';
}

