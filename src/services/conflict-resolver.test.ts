import {
  detectConflict,
  analyzeMerge,
  displayConflictSummary,
  generateConflictPatch,
  handleConflict,
} from './conflict-resolver';
import { VersionMetadata } from '../providers/types';
import { promises as fs } from 'fs';

jest.mock('fs', () => ({
  promises: {
    writeFile: jest.fn(),
  },
}));

describe('detectConflict', () => {
  let mockProvider: any;

  beforeEach(() => {
    mockProvider = {
      getSecretVersion: jest.fn(),
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should return no conflict when base metadata is null', async () => {
    const result = await detectConflict(mockProvider, 'project', 'secret', 'local content', null);

    expect(result.hasConflict).toBe(false);
  });

  it('should return no conflict when remote version matches base', async () => {
    const baseMetadata: VersionMetadata = {
      secretVersion: 'projects/test/secrets/test/versions/5',
      projectId: 'test',
      secretId: 'test',
      pullTimestamp: 123,
      provider: 'gcp',
    };

    mockProvider.getSecretVersion.mockResolvedValue({
      name: 'projects/test/secrets/test/versions/5',
      content: 'remote content',
    });

    const result = await detectConflict(
      mockProvider,
      'project',
      'secret',
      'local content',
      baseMetadata
    );

    expect(result.hasConflict).toBe(false);
  });

  it('should detect conflict when remote version differs from base', async () => {
    const baseMetadata: VersionMetadata = {
      secretVersion: 'projects/test/secrets/test/versions/5',
      projectId: 'test',
      secretId: 'test',
      pullTimestamp: 123,
      provider: 'gcp',
    };

    mockProvider.getSecretVersion
      .mockResolvedValueOnce({
        name: 'projects/test/secrets/test/versions/7',
        content: 'remote content',
      })
      .mockResolvedValueOnce({
        name: 'projects/test/secrets/test/versions/5',
        content: 'base content',
      });

    const result = await detectConflict(
      mockProvider,
      'project',
      'secret',
      'local content',
      baseMetadata
    );

    expect(result.hasConflict).toBe(true);
    expect(result.baseContent).toBe('base content');
    expect(result.remoteContent).toBe('remote content');
    expect(result.localContent).toBe('local content');
  });

  it('should handle error retrieving base version', async () => {
    const baseMetadata: VersionMetadata = {
      secretVersion: 'projects/test/secrets/test/versions/5',
      projectId: 'test',
      secretId: 'test',
      pullTimestamp: 123,
      provider: 'gcp',
    };

    mockProvider.getSecretVersion
      .mockResolvedValueOnce({
        name: 'projects/test/secrets/test/versions/7',
        content: 'remote content',
      })
      .mockRejectedValueOnce(new Error('Version not found'));

    const result = await detectConflict(
      mockProvider,
      'project',
      'secret',
      'local content',
      baseMetadata
    );

    expect(result.hasConflict).toBe(true);
    expect(result.baseContent).toBe('');
    expect(result.remoteContent).toBe('remote content');
  });
});

describe('analyzeMerge', () => {
  it('should identify auto-mergeable local changes', () => {
    const base = 'KEY1=value1\nKEY2=value2';
    const remote = 'KEY1=value1\nKEY2=value2';
    const local = 'KEY1=value1\nKEY2=new_value';

    const result = analyzeMerge(base, remote, local);

    expect(result.conflicts).toHaveLength(0);
    expect(result.autoMergeableChanges).toHaveLength(1);
    expect(result.autoMergeableChanges[0]).toMatchObject({
      key: 'KEY2',
      type: 'local_modified',
    });
  });

  it('should identify auto-mergeable remote changes', () => {
    const base = 'KEY1=value1\nKEY2=value2';
    const remote = 'KEY1=value1\nKEY2=new_value';
    const local = 'KEY1=value1\nKEY2=value2';

    const result = analyzeMerge(base, remote, local);

    expect(result.conflicts).toHaveLength(0);
    expect(result.autoMergeableChanges).toHaveLength(1);
    expect(result.autoMergeableChanges[0]).toMatchObject({
      key: 'KEY2',
      type: 'remote_modified',
    });
  });

  it('should identify conflicts when both sides change the same key', () => {
    const base = 'KEY1=value1';
    const remote = 'KEY1=remote_value';
    const local = 'KEY1=local_value';

    const result = analyzeMerge(base, remote, local);

    expect(result.conflicts).toHaveLength(1);
    expect(result.conflicts[0]).toEqual({
      key: 'KEY1',
      baseValue: 'value1',
      remoteValue: 'remote_value',
      localValue: 'local_value',
    });
    expect(result.autoMergeableChanges).toHaveLength(0);
  });

  it('should identify local additions', () => {
    const base = 'KEY1=value1';
    const remote = 'KEY1=value1';
    const local = 'KEY1=value1\nKEY2=new';

    const result = analyzeMerge(base, remote, local);

    expect(result.conflicts).toHaveLength(0);
    expect(result.autoMergeableChanges).toHaveLength(1);
    expect(result.autoMergeableChanges[0]).toMatchObject({
      key: 'KEY2',
      type: 'local_added',
    });
  });

  it('should identify remote additions', () => {
    const base = 'KEY1=value1';
    const remote = 'KEY1=value1\nKEY2=new';
    const local = 'KEY1=value1';

    const result = analyzeMerge(base, remote, local);

    expect(result.conflicts).toHaveLength(0);
    expect(result.autoMergeableChanges).toHaveLength(1);
    expect(result.autoMergeableChanges[0]).toMatchObject({
      key: 'KEY2',
      type: 'remote_added',
    });
  });

  it('should identify local deletions', () => {
    const base = 'KEY1=value1\nKEY2=value2';
    const remote = 'KEY1=value1\nKEY2=value2';
    const local = 'KEY1=value1';

    const result = analyzeMerge(base, remote, local);

    expect(result.conflicts).toHaveLength(0);
    expect(result.autoMergeableChanges).toHaveLength(1);
    expect(result.autoMergeableChanges[0]).toMatchObject({
      key: 'KEY2',
      type: 'local_deleted',
    });
  });

  it('should identify remote deletions', () => {
    const base = 'KEY1=value1\nKEY2=value2';
    const remote = 'KEY1=value1';
    const local = 'KEY1=value1\nKEY2=value2';

    const result = analyzeMerge(base, remote, local);

    expect(result.conflicts).toHaveLength(0);
    expect(result.autoMergeableChanges).toHaveLength(1);
    expect(result.autoMergeableChanges[0]).toMatchObject({
      key: 'KEY2',
      type: 'remote_deleted',
    });
  });

  it('should handle complex merge scenarios', () => {
    const base =
      'KEEP=same\nUPDATE_LOCAL=old\nUPDATE_REMOTE=old\nCONFLICT=old\nDELETE_LOCAL=gone\nDELETE_REMOTE=gone';
    const remote =
      'KEEP=same\nUPDATE_LOCAL=old\nUPDATE_REMOTE=remote_new\nCONFLICT=remote_new\nDELETE_LOCAL=gone\nNEW_REMOTE=added';
    const local =
      'KEEP=same\nUPDATE_LOCAL=local_new\nUPDATE_REMOTE=old\nCONFLICT=local_new\nDELETE_REMOTE=gone\nNEW_LOCAL=added';

    const result = analyzeMerge(base, remote, local);

    expect(result.conflicts).toHaveLength(1);
    expect(result.conflicts[0].key).toBe('CONFLICT');
    expect(result.autoMergeableChanges).toHaveLength(6);
  });

  it('should not report unchanged keys', () => {
    const base = 'KEY1=value1\nKEY2=value2';
    const remote = 'KEY1=value1\nKEY2=value2';
    const local = 'KEY1=value1\nKEY2=value2';

    const result = analyzeMerge(base, remote, local);

    expect(result.conflicts).toHaveLength(0);
    expect(result.autoMergeableChanges).toHaveLength(0);
  });
});

describe('displayConflictSummary', () => {
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
  });

  it('should display auto-mergeable changes', () => {
    const autoMergeableChanges = [
      { key: 'KEY1', type: 'local_added' as const, localValue: 'new' },
      { key: 'KEY2', type: 'remote_modified' as const, remoteValue: 'changed' },
    ];

    displayConflictSummary([], autoMergeableChanges);

    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Auto-mergeable changes'));
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('KEY1'));
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('KEY2'));
  });

  it('should display conflicts', () => {
    const conflicts = [
      {
        key: 'CONFLICT_KEY',
        baseValue: 'base',
        remoteValue: 'remote',
        localValue: 'local',
      },
    ];

    displayConflictSummary(conflicts, []);

    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('CONFLICT_KEY'));
  });

  it('should show message when no conflicts', () => {
    displayConflictSummary([], [{ key: 'KEY1', type: 'local_added' as const, localValue: 'new' }]);

    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('No conflicts detected'));
  });
});

describe('generateConflictPatch', () => {
  beforeEach(() => {
    (fs.writeFile as jest.Mock).mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should generate patch file with conflicts', async () => {
    const conflicts = [
      {
        key: 'KEY1',
        baseValue: 'base',
        remoteValue: 'remote',
        localValue: 'local',
      },
    ];
    const autoMergeableChanges: any[] = [];

    await generateConflictPatch(
      'test.conflict-patch',
      conflicts,
      autoMergeableChanges,
      'version/5',
      'version/7',
      'test.env'
    );

    expect(fs.writeFile).toHaveBeenCalledWith(
      'test.conflict-patch',
      expect.stringContaining('<<<<<<< LOCAL'),
      'utf8'
    );
    expect(fs.writeFile).toHaveBeenCalledWith(
      'test.conflict-patch',
      expect.stringContaining('>>>>>>> REMOTE'),
      'utf8'
    );
  });

  it('should include auto-mergeable changes in patch', async () => {
    const conflicts: any[] = [];
    const autoMergeableChanges = [
      { key: 'KEY1', type: 'local_added' as const, localValue: 'new_value' },
    ];

    await generateConflictPatch(
      'test.conflict-patch',
      conflicts,
      autoMergeableChanges,
      'version/5',
      'version/7',
      'test.env'
    );

    const writtenContent = (fs.writeFile as jest.Mock).mock.calls[0][1];
    expect(writtenContent).toContain('AUTO-MERGEABLE CHANGES');
    expect(writtenContent).toContain('KEY1=new_value');
  });

  it('should show clean merge message when no conflicts', async () => {
    const conflicts: any[] = [];
    const autoMergeableChanges = [
      { key: 'KEY1', type: 'local_added' as const, localValue: 'new_value' },
    ];

    await generateConflictPatch(
      'test.conflict-patch',
      conflicts,
      autoMergeableChanges,
      'version/5',
      'version/7',
      'test.env'
    );

    const writtenContent = (fs.writeFile as jest.Mock).mock.calls[0][1];
    expect(writtenContent).toContain('CLEAN MERGED RESULT');
  });
});

describe('handleConflict', () => {
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    (fs.writeFile as jest.Mock).mockResolvedValue(undefined);
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    jest.clearAllMocks();
  });

  it('should return patch file name', async () => {
    const result = await handleConflict(
      'KEY1=base',
      'KEY1=remote',
      'KEY1=local',
      '.env',
      'version/5',
      'version/7'
    );

    expect(result).toBe('.env.conflict-patch');
  });

  it('should handle custom file names', async () => {
    const result = await handleConflict(
      'KEY1=base',
      'KEY1=remote',
      'KEY1=local',
      'custom.env',
      'version/5',
      'version/7'
    );

    expect(result).toBe('custom.conflict-patch');
  });

  it('should handle file names with extensions', async () => {
    const result = await handleConflict(
      'KEY1=base',
      'KEY1=remote',
      'KEY1=local',
      'production.env',
      'version/5',
      'version/7'
    );

    expect(result).toBe('production.conflict-patch');
  });

  it('should analyze merge and generate patch', async () => {
    await handleConflict(
      'KEY1=base',
      'KEY1=remote',
      'KEY1=local',
      '.env',
      'version/5',
      'version/7'
    );

    expect(fs.writeFile).toHaveBeenCalled();
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Three-Way Merge Analysis'));
  });
});
