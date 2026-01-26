import { promises as fs } from 'fs';
import * as path from 'path';

export interface EnvisterStatus {
  version: string;
  provider: string;
  projectId: string;
  region?: string;
  secretVersion?: string;
  secretId?: string;
  pullTimestamp?: string;
  createdAt: string;
  updatedAt: string;
}

const STATUS_FILE_NAME = '.envister.status.json';
const STATUS_VERSION = '1.0.0';

export class ConfigManager {
  private statusPath: string;
  private status: EnvisterStatus | null = null;

  constructor(workingDir: string = process.cwd()) {
    this.statusPath = path.join(workingDir, STATUS_FILE_NAME);
  }

  async load(): Promise<EnvisterStatus | null> {
    if (this.status) {
      return this.status;
    }

    try {
      const content = await fs.readFile(this.statusPath, 'utf8');
      this.status = JSON.parse(content);
      return this.status;
    } catch (error) {
      return null;
    }
  }

  async save(status: EnvisterStatus): Promise<void> {
    this.status = status;
    const sorted = this.sortStatus(status);
    const content = JSON.stringify(sorted, null, 2);
    await fs.writeFile(this.statusPath, content + '\n', 'utf8');
  }

  private sortStatus(status: EnvisterStatus): EnvisterStatus {
    // Define logical key order: meta → config → secret info → timestamps
    const keyOrder: (keyof EnvisterStatus)[] = [
      'version',
      'provider',
      'projectId',
      'region',
      'secretId',
      'secretVersion',
      'pullTimestamp',
      'createdAt',
      'updatedAt',
    ];

    const sorted: Partial<EnvisterStatus> = {};
    for (const key of keyOrder) {
      if (status[key] !== undefined) {
        (sorted as Record<string, unknown>)[key] = status[key];
      }
    }

    return sorted as EnvisterStatus;
  }

  async initialize(
    provider: string,
    projectId: string,
    region?: string
  ): Promise<EnvisterStatus> {
    const now = this.formatTimestamp(new Date());
    const status: EnvisterStatus = {
      version: STATUS_VERSION,
      provider,
      projectId,
      region,
      createdAt: now,
      updatedAt: now,
    };

    await this.save(status);
    return status;
  }

  async update(updates: Partial<Omit<EnvisterStatus, 'version' | 'createdAt'>>): Promise<void> {
    const current = await this.load();
    if (!current) {
      throw new Error('Status not initialized. Run envister init first.');
    }

    const updated: EnvisterStatus = {
      ...current,
      ...updates,
      updatedAt: this.formatTimestamp(new Date()),
    };

    await this.save(updated);
  }

  async updateSecretInfo(secretId: string, secretVersion: string): Promise<void> {
    await this.update({
      secretId,
      secretVersion,
      pullTimestamp: this.formatTimestamp(new Date()),
    });
  }

  getStatusPath(): string {
    return this.statusPath;
  }

  getConfigPath(): string {
    return this.statusPath;
  }

  async exists(): Promise<boolean> {
    try {
      await fs.access(this.statusPath);
      return true;
    } catch {
      return false;
    }
  }

  private formatTimestamp(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }
}

let globalConfigManager: ConfigManager | null = null;

export function getConfigManager(workingDir?: string): ConfigManager {
  if (!globalConfigManager || workingDir) {
    globalConfigManager = new ConfigManager(workingDir);
  }
  return globalConfigManager;
}
