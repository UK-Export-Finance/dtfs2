import zod from 'zod';

export const dateFromIsoStringSchema = zod
  .string()
  .datetime()
  .transform((val) => new Date(val));
