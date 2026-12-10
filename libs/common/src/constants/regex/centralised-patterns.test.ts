import { REGEX } from '.';

describe('centralised UI and Cypress patterns', () => {
  it('preserves numeric validation boundaries', () => {
    expect(REGEX.SIGNED_INTEGER.test('-12')).toBe(true);
    expect(REGEX.SIGNED_INTEGER.test('+12')).toBe(false);
    expect(REGEX.OPTIONAL_DIGITS.test('')).toBe(true);
    expect(REGEX.OPTIONAL_DIGITS.test('12a')).toBe(false);
    expect(REGEX.DIGIT.test('a1')).toBe(true);
    expect(REGEX.DIGIT.test('abc')).toBe(false);
    expect(['1', '80'].every((value) => REGEX.COVER_PERCENTAGE_ONE_TO_EIGHTY.test(value))).toBe(true);
    expect(['0', '01', '81'].every((value) => !REGEX.COVER_PERCENTAGE_ONE_TO_EIGHTY.test(value))).toBe(true);
  });

  it('preserves security text and file-extension validation', () => {
    expect(REGEX.SECURITY_DETAILS.test("Security 1, Ltd.'")).toBe(true);
    expect(REGEX.SECURITY_DETAILS.test('Security / 1')).toBe(false);
    expect(REGEX.FILE_EXTENSION(['pdf', 'doc']).test('.pdf')).toBe(true);
    expect(REGEX.FILE_EXTENSION(['pdf', 'doc']).test('file.PDF')).toBe(false);
  });

  it('preserves payment ID captures and thousands formatting', () => {
    expect(REGEX.PAYMENT_GROUP_RADIO_ID.exec('paymentIds-1,2')?.groups?.commaSeparatedIds).toBe('1,2');
    expect('1234.56'.replace(REGEX.THOUSANDS_SEPARATOR_POSITION, '$&,')).toBe('1,234.56');
  });

  it('preserves the Cypress assertion patterns', () => {
    expect(REGEX.DASHBOARD_SHORT_DATE.test('2 Jan 2024')).toBe(true);
    expect(REGEX.DASHBOARD_SHORT_DATE.test('2 January 2024')).toBe(false);
    expect(REGEX.MAILTO_PREFIX.test('mailto:help@example.com')).toBe(true);
    expect(REGEX.MAILTO_PREFIX.test('https://example.com')).toBe(false);
    expect(REGEX.AMENDMENT_HEADING_DATA_CY.test('amendment--heading-12')).toBe(true);
    expect(REGEX.AMENDMENT_HEADING_DATA_CY.test('amendment--heading-x')).toBe(false);
    expect(REGEX.SUPPLY_CONTRACT_SUBMITTED.test('Supply Contract submitted to UKEF.')).toBe(true);
    expect(REGEX.SUPPLY_CONTRACT_RETURNED.test('Supply Contract returned to maker.')).toBe(true);
    expect(REGEX.SUPPLY_CONTRACT_ABANDONED.test('Supply Contract abandoned.')).toBe(true);
    expect(REGEX.SUPPLY_CONTRACT_SUBMITTED_FOR_REVIEW.test('Supply Contract submitted for review.')).toBe(true);
  });
});
