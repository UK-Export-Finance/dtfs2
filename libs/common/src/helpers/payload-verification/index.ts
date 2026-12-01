import zod from 'zod';
import { IsVerifiedPayloadParams } from '@ukef/types/payload-verification';
import { isVerifiedPayloadByZod } from './is-verified-payload-by-zod';
import { isVerifiedPayloadByType } from './is-verified-payload-by-type';

/**
 * Checks to see if the payload matches the template
 * Can use either type of schema
 * New implementation should use schema and zod
 */
export const isVerifiedPayload = ({ payload, template }: IsVerifiedPayloadParams): boolean => {
  if (template instanceof zod.ZodType) {
    return isVerifiedPayloadByZod({ payload, template });
  }

  return isVerifiedPayloadByType({ payload, template });
};
