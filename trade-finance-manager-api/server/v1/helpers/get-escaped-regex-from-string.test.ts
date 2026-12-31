import { getEscapedRegexFromString } from './get-escaped-regex-from-string';

describe('getEscapedRegexFromString', () => {
  it('should return a regex', () => {
    const string = 'test';
    const result = getEscapedRegexFromString(string);

    expect(result.source).toEqual('^test$');
    expect(result.flags).toEqual('i');
  });

  it('should return a regex with special characters escaped', () => {
    const string = 'test*';
    const result = getEscapedRegexFromString(string);

    expect(result.source).toEqual('^test\\*$');
    expect(result.flags).toEqual('i');
    expect(result.test('TEST*')).toEqual(true);
    expect(result.test('test123')).toEqual(false);
  });
});
