import { isValidExporterName, isValidIndustryId, isValidPartyUrn, isValidPostcode, isValidSiteId } from './inputValidations';
import { validUkefId } from './validUkefId';

describe('shared input validation patterns', () => {
  it.each([
    ['postcode', isValidPostcode, 'SW1A2HQ', 'SW1A 2HQ'],
    ['industry ID', isValidIndustryId, '12345', '1234'],
    ['party URN', isValidPartyUrn, '12345678', '1234567'],
    ['exporter name', isValidExporterName, 'Example Ltd', 'Example*Ltd'],
    ['site name', isValidSiteId, 'Example Site', 'Example, Site'],
  ])('validates %s', (_description, validate, valid, invalid) => {
    expect(validate(valid)).toBe(true);
    expect(validate(invalid)).toBe(false);
  });

  it('validates a UKEF ID', () => {
    expect(validUkefId('1234567890')).toBe('1234567890');
    expect(validUkefId('123456789')).toBe(false);
  });
});
