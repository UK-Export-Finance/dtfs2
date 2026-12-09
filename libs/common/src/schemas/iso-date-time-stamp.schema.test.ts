import { withIsoDateTimeStampSchemaTests } from '@ukef/test-helpers/schemas/custom-types-tests/with-iso-date-time-stamp-schema.tests';
import { ISO_DATE_TIME_STAMP_SCHEMA } from './iso-date-time-stamp.schema';

describe('ISO_DATE_TIME_STAMP_SCHEMA', () => {
  withIsoDateTimeStampSchemaTests({
    schema: ISO_DATE_TIME_STAMP_SCHEMA,
    getTestObjectWithUpdatedParameter: (newValue) => newValue,
    getUpdatedParameterFromParsedTestObject: (data) => data,
  });

  it('accepts a negative timezone offset', () => {
    expect(ISO_DATE_TIME_STAMP_SCHEMA.safeParse('2024-05-17T15:35:32.496 -05:00').success).toBe(true);
  });
});
