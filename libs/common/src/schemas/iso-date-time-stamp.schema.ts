import zod from 'zod';
import { REGEX } from '@ukef/constants/regex';

/**
 * ISO datetimes throughout the codebase vary due to mixed implementation
 * The following regex complies with what getNowAsUtcISOString returns
 */
export const ISO_DATE_TIME_STAMP_SCHEMA = zod.string().regex(REGEX.ISO_DATE_TIME_STAMP);


