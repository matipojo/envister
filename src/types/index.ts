export interface EnvVariables {
  [key: string]: string;
}

export interface EnvChanges {
  new: EnvVariables;
  updated: Record<string, { old: string; new: string }>;
  deleted: EnvVariables;
}

export interface ConflictInfo {
  hasConflict: boolean;
  baseContent?: string;
  remoteContent?: string;
  localContent?: string;
  baseVersion?: string;
  remoteVersion?: string;
}

export interface ConflictChange {
  key: string;
  type:
    | 'local_added'
    | 'local_modified'
    | 'local_deleted'
    | 'remote_added'
    | 'remote_modified'
    | 'remote_deleted';
  baseValue?: string;
  remoteValue?: string;
  localValue?: string;
}

export interface Conflict {
  key: string;
  baseValue?: string;
  remoteValue?: string;
  localValue?: string;
}

export interface MergeAnalysis {
  conflicts: Conflict[];
  autoMergeableChanges: ConflictChange[];
}

export interface GcloudConfig {
  account: string;
  project: string;
}
