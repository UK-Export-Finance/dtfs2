import zod from 'zod';
import { ObjectId } from 'mongodb';

export const MongoObjectIdSchema = zod.coerce.string().refine((maybeId) => ObjectId.isValid(maybeId), {
  message: '_id must be a valid mongo object id',
});
