import zod from 'zod';
import { parseISO } from 'date-fns';
import { ISO_BASIC_TIMEZONE_OFFSET_REGEX } from '@ukef/constants';
import { IsoDateTimeStamp } from '@ukef/types';

/**
 * Accepts both basic (+0100) and extended (+01:00) timezone offsets.
 * Basic offsets are normalised before validation because Zod 4 only accepts extended offsets.
 */
export const ISO_DATE_TIME_STAMP_TO_DATE_SCHEMA = zod
  .string()
  .transform((value) => value.replace(ISO_BASIC_TIMEZONE_OFFSET_REGEX, '$1:$2'))
  .pipe(zod.string().datetime({ offset: true }))
  .transform((isoTimestamp: IsoDateTimeStamp) => parseISO(isoTimestamp));
