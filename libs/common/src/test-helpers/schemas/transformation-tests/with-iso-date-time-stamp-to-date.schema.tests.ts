import { ZodType } from 'zod';
import { WithSchemaTestParams } from '@ukef/test-helpers/schemas/types/with-schema-test.type';
import { withDefaultOptionsTests } from '@ukef/test-helpers/schemas/primitive-types-tests/with-default-options.tests';

export const withIsoDateTimeStampToDateSchemaTests = <Schema extends ZodType>({
  schema,
  options = {},
  getTestObjectWithUpdatedParameter,
  getUpdatedParameterFromParsedTestObject,
}: WithSchemaTestParams<Schema>) => {
  describe('with ISO_DATE_TIME_STAMP_TO_DATE_SCHEMA tests', () => {
    withDefaultOptionsTests({
      schema,
      options,
      getTestObjectWithUpdatedParameter,
      getUpdatedParameterFromParsedTestObject,
    });

    it('should fail parsing if the parameter is not a valid iso date with offset', () => {
      const { success } = schema.safeParse(getTestObjectWithUpdatedParameter('2023-10-01T12:00:00'));
      expect(success).toBe(false);
    });

    it('should pass parsing if the parameter is a valid iso date with offset', () => {
      const { success } = schema.safeParse(getTestObjectWithUpdatedParameter('2023-10-01T12:00:00Z'));
      expect(success).toBe(true);
    });

    it('should transform the string into a date object', () => {
      const testDateAsIsoTimeStamp = '2023-10-01T12:00:00Z';

      const { data } = schema.safeParse(getTestObjectWithUpdatedParameter(testDateAsIsoTimeStamp));
      expect(getUpdatedParameterFromParsedTestObject(data)).toEqual(new Date(testDateAsIsoTimeStamp));
    });

    it.each([
      ['2023-10-01T12:00:00+0530', '2023-10-01T06:30:00Z'],
      ['2023-10-01T12:00:00+05:30', '2023-10-01T06:30:00Z'],
      ['2023-10-01T12:00:00-0230', '2023-10-01T14:30:00Z'],
      ['2023-10-01T12:00:00-02:30', '2023-10-01T14:30:00Z'],
    ])('should transform %s to the correct date', (timestamp, expected) => {
      const data = schema.parse(getTestObjectWithUpdatedParameter(timestamp));
      expect(getUpdatedParameterFromParsedTestObject(data)).toEqual(new Date(expected));
    });

    it.each(['2023-10-01T12:00:00+01', '2023-10-01T12:00:00+0100extra'])('should reject a malformed offset: %s', (timestamp) => {
      expect(schema.safeParse(getTestObjectWithUpdatedParameter(timestamp)).success).toBe(false);
    });
  });
};
