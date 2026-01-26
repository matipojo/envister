import { parseCliConfig, hasMinimalConfig } from './setup';

describe('Config Setup', () => {
  describe('parseCliConfig', () => {
    it('should parse provider flag', () => {
      const args = ['pull', 'project', 'secret', '--provider', 'aws'];
      const config = parseCliConfig(args);

      expect(config.provider).toBe('aws');
    });

    it('should parse project flag', () => {
      const args = ['pull', 'project', 'secret', '--project', 'my-project'];
      const config = parseCliConfig(args);

      expect(config.projectId).toBe('my-project');
    });

    it('should parse region flag', () => {
      const args = ['pull', 'project', 'secret', '--region', 'us-west-2'];
      const config = parseCliConfig(args);

      expect(config.region).toBe('us-west-2');
    });

    it('should parse multiple flags', () => {
      const args = [
        'pull',
        'project',
        'secret',
        '--provider',
        'aws',
        '--project',
        'my-project',
        '--region',
        'eu-west-1',
      ];
      const config = parseCliConfig(args);

      expect(config).toEqual({
        provider: 'aws',
        projectId: 'my-project',
        region: 'eu-west-1',
      });
    });

    it('should return empty config when no flags present', () => {
      const args = ['pull', 'project', 'secret'];
      const config = parseCliConfig(args);

      expect(config).toEqual({});
    });

    it('should ignore flag without value', () => {
      const args = ['pull', 'project', 'secret', '--provider'];
      const config = parseCliConfig(args);

      expect(config.provider).toBeUndefined();
    });

    it('should handle flags in any position', () => {
      const args = [
        '--provider',
        'gcp',
        'pull',
        '--region',
        'us-central1',
        'project',
        'secret',
        '--project',
        'my-gcp-project',
      ];
      const config = parseCliConfig(args);

      expect(config).toEqual({
        provider: 'gcp',
        projectId: 'my-gcp-project',
        region: 'us-central1',
      });
    });
  });

  describe('hasMinimalConfig', () => {
    it('should return true when provider and projectId are present', () => {
      const config = {
        provider: 'aws',
        projectId: 'my-project',
      };

      expect(hasMinimalConfig(config)).toBe(true);
    });

    it('should return true when region is also present', () => {
      const config = {
        provider: 'aws',
        projectId: 'my-project',
        region: 'us-west-2',
      };

      expect(hasMinimalConfig(config)).toBe(true);
    });

    it('should return false when provider is missing', () => {
      const config = {
        projectId: 'my-project',
      };

      expect(hasMinimalConfig(config)).toBe(false);
    });

    it('should return false when projectId is missing', () => {
      const config = {
        provider: 'aws',
      };

      expect(hasMinimalConfig(config)).toBe(false);
    });

    it('should return false when both are missing', () => {
      const config = {};

      expect(hasMinimalConfig(config)).toBe(false);
    });

    it('should return false when values are empty strings', () => {
      const config = {
        provider: '',
        projectId: '',
      };

      expect(hasMinimalConfig(config)).toBe(false);
    });
  });
});

