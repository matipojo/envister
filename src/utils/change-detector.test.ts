import { compareEnvObjects, displayChanges } from './change-detector';
import { EnvVariables } from '../types';

describe('compareEnvObjects', () => {
  it('should detect new keys', () => {
    const oldEnv: EnvVariables = { KEY1: 'value1' };
    const newEnv: EnvVariables = { KEY1: 'value1', KEY2: 'value2' };

    const changes = compareEnvObjects(oldEnv, newEnv);

    expect(changes.new).toEqual({ KEY2: 'value2' });
    expect(changes.updated).toEqual({});
    expect(changes.deleted).toEqual({});
  });

  it('should detect updated keys', () => {
    const oldEnv: EnvVariables = { KEY1: 'old_value' };
    const newEnv: EnvVariables = { KEY1: 'new_value' };

    const changes = compareEnvObjects(oldEnv, newEnv);

    expect(changes.new).toEqual({});
    expect(changes.updated).toEqual({
      KEY1: { old: 'old_value', new: 'new_value' },
    });
    expect(changes.deleted).toEqual({});
  });

  it('should detect deleted keys', () => {
    const oldEnv: EnvVariables = { KEY1: 'value1', KEY2: 'value2' };
    const newEnv: EnvVariables = { KEY1: 'value1' };

    const changes = compareEnvObjects(oldEnv, newEnv);

    expect(changes.new).toEqual({});
    expect(changes.updated).toEqual({});
    expect(changes.deleted).toEqual({ KEY2: 'value2' });
  });

  it('should detect all types of changes simultaneously', () => {
    const oldEnv: EnvVariables = {
      KEEP: 'same',
      UPDATE: 'old',
      DELETE: 'gone',
    };
    const newEnv: EnvVariables = {
      KEEP: 'same',
      UPDATE: 'new',
      NEW: 'added',
    };

    const changes = compareEnvObjects(oldEnv, newEnv);

    expect(changes.new).toEqual({ NEW: 'added' });
    expect(changes.updated).toEqual({
      UPDATE: { old: 'old', new: 'new' },
    });
    expect(changes.deleted).toEqual({ DELETE: 'gone' });
  });

  it('should return empty changes when envs are identical', () => {
    const oldEnv: EnvVariables = { KEY1: 'value1', KEY2: 'value2' };
    const newEnv: EnvVariables = { KEY1: 'value1', KEY2: 'value2' };

    const changes = compareEnvObjects(oldEnv, newEnv);

    expect(changes.new).toEqual({});
    expect(changes.updated).toEqual({});
    expect(changes.deleted).toEqual({});
  });

  it('should handle empty old env', () => {
    const oldEnv: EnvVariables = {};
    const newEnv: EnvVariables = { KEY1: 'value1' };

    const changes = compareEnvObjects(oldEnv, newEnv);

    expect(changes.new).toEqual({ KEY1: 'value1' });
    expect(changes.updated).toEqual({});
    expect(changes.deleted).toEqual({});
  });

  it('should handle empty new env', () => {
    const oldEnv: EnvVariables = { KEY1: 'value1' };
    const newEnv: EnvVariables = {};

    const changes = compareEnvObjects(oldEnv, newEnv);

    expect(changes.new).toEqual({});
    expect(changes.updated).toEqual({});
    expect(changes.deleted).toEqual({ KEY1: 'value1' });
  });
});

describe('displayChanges', () => {
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
  });

  it('should return false when there are no changes', () => {
    const changes = {
      new: {},
      updated: {},
      deleted: {},
    };

    const hasChanges = displayChanges(changes);

    expect(hasChanges).toBe(false);
    expect(consoleLogSpy).toHaveBeenCalledWith(
      '📋 No changes detected between current secret and file content.'
    );
  });

  it('should return true and display new keys', () => {
    const changes = {
      new: { KEY1: 'value1' },
      updated: {},
      deleted: {},
    };

    const hasChanges = displayChanges(changes);

    expect(hasChanges).toBe(true);
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('New keys (1)'));
    expect(consoleLogSpy).toHaveBeenCalledWith('   + KEY1=value1');
  });

  it('should truncate long values in new keys', () => {
    const longValue = 'a'.repeat(60);
    const changes = {
      new: { KEY1: longValue },
      updated: {},
      deleted: {},
    };

    displayChanges(changes);

    expect(consoleLogSpy).toHaveBeenCalledWith(`   + KEY1=${'a'.repeat(47)}...`);
  });

  it('should display updated keys', () => {
    const changes = {
      new: {},
      updated: { KEY1: { old: 'old_value', new: 'new_value' } },
      deleted: {},
    };

    const hasChanges = displayChanges(changes);

    expect(hasChanges).toBe(true);
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Updated keys (1)'));
    expect(consoleLogSpy).toHaveBeenCalledWith('   ~ KEY1');
    expect(consoleLogSpy).toHaveBeenCalledWith('     - old_value');
    expect(consoleLogSpy).toHaveBeenCalledWith('     + new_value');
  });

  it('should truncate long values in updated keys', () => {
    const longOld = 'a'.repeat(40);
    const longNew = 'b'.repeat(40);
    const changes = {
      new: {},
      updated: { KEY1: { old: longOld, new: longNew } },
      deleted: {},
    };

    displayChanges(changes);

    expect(consoleLogSpy).toHaveBeenCalledWith(`     - ${'a'.repeat(27)}...`);
    expect(consoleLogSpy).toHaveBeenCalledWith(`     + ${'b'.repeat(27)}...`);
  });

  it('should display deleted keys', () => {
    const changes = {
      new: {},
      updated: {},
      deleted: { KEY1: 'value1' },
    };

    const hasChanges = displayChanges(changes);

    expect(hasChanges).toBe(true);
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Deleted keys (1)'));
    expect(consoleLogSpy).toHaveBeenCalledWith('   - KEY1=value1');
  });

  it('should display all types of changes', () => {
    const changes = {
      new: { NEW_KEY: 'new_value' },
      updated: { UPDATE_KEY: { old: 'old_value', new: 'new_value' } },
      deleted: { DELETE_KEY: 'deleted_value' },
    };

    const hasChanges = displayChanges(changes);

    expect(hasChanges).toBe(true);
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Changes Summary'));
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('New keys (1)'));
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Updated keys (1)'));
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Deleted keys (1)'));
  });
});

