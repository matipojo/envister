import { parseEnvContent } from './env-parser';

describe('parseEnvContent', () => {
  it('should parse simple key-value pairs', () => {
    const content = 'KEY1=value1\nKEY2=value2';
    const result = parseEnvContent(content);

    expect(result).toEqual({
      KEY1: 'value1',
      KEY2: 'value2',
    });
  });

  it('should skip empty lines', () => {
    const content = 'KEY1=value1\n\n\nKEY2=value2';
    const result = parseEnvContent(content);

    expect(result).toEqual({
      KEY1: 'value1',
      KEY2: 'value2',
    });
  });

  it('should skip comment lines', () => {
    const content = '# This is a comment\nKEY1=value1\n# Another comment\nKEY2=value2';
    const result = parseEnvContent(content);

    expect(result).toEqual({
      KEY1: 'value1',
      KEY2: 'value2',
    });
  });

  it('should handle values with equals signs', () => {
    const content = 'DATABASE_URL=postgres://user:pass@host:5432/db?param=value';
    const result = parseEnvContent(content);

    expect(result).toEqual({
      DATABASE_URL: 'postgres://user:pass@host:5432/db?param=value',
    });
  });

  it('should handle quoted values', () => {
    const content = 'KEY1="value with spaces"\nKEY2=\'single quotes\'';
    const result = parseEnvContent(content);

    expect(result).toEqual({
      KEY1: '"value with spaces"',
      KEY2: "'single quotes'",
    });
  });

  it('should handle empty values', () => {
    const content = 'KEY1=\nKEY2=value2';
    const result = parseEnvContent(content);

    expect(result).toEqual({
      KEY1: '',
      KEY2: 'value2',
    });
  });

  it('should trim whitespace around keys and values', () => {
    const content = '  KEY1  =  value1  \n  KEY2=value2';
    const result = parseEnvContent(content);

    expect(result).toEqual({
      KEY1: 'value1',
      KEY2: 'value2',
    });
  });

  it('should skip lines without equals sign', () => {
    const content = 'KEY1=value1\nINVALID_LINE\nKEY2=value2';
    const result = parseEnvContent(content);

    expect(result).toEqual({
      KEY1: 'value1',
      KEY2: 'value2',
    });
  });

  it('should handle empty content', () => {
    const result = parseEnvContent('');
    expect(result).toEqual({});
  });

  it('should handle content with only comments and empty lines', () => {
    const content = '# Comment 1\n\n# Comment 2\n\n';
    const result = parseEnvContent(content);
    expect(result).toEqual({});
  });

  it('should handle multiline values on a single line', () => {
    const content = 'MULTI=line1\\nline2\\nline3';
    const result = parseEnvContent(content);

    expect(result).toEqual({
      MULTI: 'line1\\nline2\\nline3',
    });
  });
});

