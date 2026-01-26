import { SecretManagerServiceClient } from '@google-cloud/secret-manager';
import { getGcloudToken } from './gcloud-auth';

export async function createGcpSecretsClient(): Promise<SecretManagerServiceClient> {
  const token = await getGcloudToken();

  return new SecretManagerServiceClient({
    authClient: {
      async getRequestHeaders() {
        const headers: Record<string, string> & {
          forEach?: (cb: (value: string, key: string) => void) => void;
        } = {
          authorization: `Bearer ${token}`,
        };
        headers.forEach = function (callback: (value: string, key: string) => void) {
          Object.entries(this).forEach(([key, value]) => {
            if (key !== 'forEach') callback(value as string, key);
          });
        };
        return headers;
      },
    } as any,
  });
}

export async function accessGcpSecretVersion(
  client: SecretManagerServiceClient,
  projectId: string,
  secretId: string,
  version = 'latest'
): Promise<any> {
  const [versionResponse] = await client.accessSecretVersion({
    name: `projects/${projectId}/secrets/${secretId}/versions/${version}`,
  });

  return versionResponse;
}

export async function addGcpSecretVersion(
  client: SecretManagerServiceClient,
  projectId: string,
  secretId: string,
  content: string
): Promise<any> {
  const [version] = await client.addSecretVersion({
    parent: `projects/${projectId}/secrets/${secretId}`,
    payload: {
      data: Buffer.from(content, 'utf8'),
    },
  });

  return version;
}

export async function listGcpSecrets(
  client: SecretManagerServiceClient,
  projectId: string
): Promise<Array<{ name: string; createTime?: { seconds?: number } }>> {
  const [secrets] = await client.listSecrets({
    parent: `projects/${projectId}`,
  });

  return secrets as Array<{ name: string; createTime?: { seconds?: number } }>;
}

export function getGcpSecretContent(version: any): string {
  if (version.payload?.data) {
    return version.payload.data.toString();
  }
  return '';
}
