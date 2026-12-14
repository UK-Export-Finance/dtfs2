import { REGEX } from '.';

describe('combined regex patterns', () => {
  it('should retain filename, spreadsheet and fileshare patterns', () => {
    expect(REGEX.CELL_ADDRESS.exec('AB12')?.slice(1)).toEqual(['AB', '12']);
    expect(REGEX.FILE_EXTENSION(['pdf']).test('.pdf')).toBe(true);
    expect(REGEX.FILE_NAME(['pdf']).test('.pdf')).toBe(false);
    expect(REGEX.FILE_NAME(['pdf']).test('report.pdf')).toBe(true);
    expect('folder/child/'.match(REGEX.FILESHARE_FINAL_PATH_COMPONENT)?.[0]).toBe('/child/');
    expect('file.tar.gz'.match(REGEX.FILENAME_EXTENSION_SEGMENTS)).toEqual(['.tar', '.gz']);
    expect('file.tar.gz'.match(REGEX.FILENAME_EXTENSION_SUFFIX)?.[0]).toBe('.gz');
    expect('file.pdf'.match(REGEX.UPLOAD_FILE_EXTENSION)?.[0]).toBe('.pdf');
  });

  it('should retain  string patterns from both branches', () => {
    expect('0123456789abcdef0123456789abcdef'.replace(REGEX.GUID_FORMAT, '$1-$2-$3-$4-$5')).toBe('01234567-89ab-cdef-0123-456789abcdef');
    expect('a/b c'.replace(REGEX.WHITESPACE_OR_SLASH, '-')).toBe('a-b-c');
    expect('a\r\nb\rc\n'.replace(REGEX.LINE_ENDING, ' ')).toBe('a b c ');
    expect('a\tb'.replace(REGEX.WHITESPACE, ' ')).toBe('a b');
    expect('a\u0001\u0002b'.replace(REGEX.NON_PRINTABLE_ASCII, ' ')).toBe('a b');
    expect('1,234'.replace(REGEX.COMMA_BEFORE_THREE_DIGITS, '$1')).toBe('1234');
    expect('1234.56'.replace(REGEX.THOUSANDS_SEPARATOR_POSITION, '$&,')).toBe('1,234.56');
    expect(REGEX.CASE_INSENSITIVE_EXACT_PATTERN('test\\*').test('TEST*')).toBe(true);
    expect(REGEX.CASE_INSENSITIVE_EXACT_PATTERN('test\\*').test('TEST123')).toBe(false);
  });

  it('should retain report period and abbreviated-month date patterns', () => {
    expect(REGEX.REPORT_PERIOD_IN_FILENAME('(January|Jan|01)', '[-_]', '2024').test('report_jan-2024.csv')).toBe(true);
    expect('3-2024'.replace(REGEX.REPORT_PERIOD_SINGLE_DIGIT_MONTH, '0$1')).toBe('03-2024');
    expect(REGEX.DAY_MONTH_NAME_YEAR.test('01 Jan 2024')).toBe(true);
    expect(REGEX.DAY_MONTH_NAME_YEAR.test('1 Jan 2024')).toBe(false);
  });
});
