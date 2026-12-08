import crypto from 'crypto';
import jsonwebtoken from 'jsonwebtoken';
import {
  DocumentNotCreatedError,
  EntraIdUser,
  MONGO_DB_COLLECTIONS,
  PORTAL_LOGIN_STATUS,
  TIMEZONE,
  USER_STATUS,
  PortalUser,
  generatePasswordHash,
} from '@ukef/dtfs2-common';
import { generateAuditDatabaseRecordFromAuditDetails, generateSystemAuditDetails } from '@ukef/dtfs2-common/change-stream';
import { ENTRA_ID_USER_TO_UPSERT_TFM_USER_REQUEST_SCHEMA } from '@ukef/dtfs2-common/schemas';
import { mongoDbClient } from 'drivers/db-client';

const PRIV_KEY = Buffer.from(process.env.JWT_SIGNING_KEY ?? '', 'base64').toString('ascii');

/**
 * Seeds SSO-ready TFM users directly, without performing authentication or
 * starting the Entra mock. Uses the same identity mapping, active status and
 * system audit records as SSO user creation, but does not create login sessions.
 * All accounts are validated before the batch is inserted.
 *
 * @param users - Mock Entra identities to seed after TFM user cleanup.
 * @throws If validation or insertion fails, or the write is not acknowledged.
 */
export const createMockSsoTfmUsers = async (users: EntraIdUser[]): Promise<void> => {
  try {
    console.info('Creating mock SSO TFM users');

    const usersToInsert = users.map((user) => ({
      ...ENTRA_ID_USER_TO_UPSERT_TFM_USER_REQUEST_SCHEMA.parse(user),
      status: USER_STATUS.ACTIVE,
      auditRecord: generateAuditDatabaseRecordFromAuditDetails(generateSystemAuditDetails()),
    }));

    const collection = await mongoDbClient.getCollection(MONGO_DB_COLLECTIONS.TFM_USERS);

    const result = await collection.insertMany(usersToInsert);

    if (!result.acknowledged) {
      console.error('Failed to insert mock SSO TFM users: write not acknowledged.');
      throw new DocumentNotCreatedError();
    }

    console.info('\n\r✅ Successfully inserted mock SSO TFM users.\n\r');
  } catch (error) {
    console.error('Error creating mock SSO TFM users: %o', error);
    throw new Error('Failed to create mock SSO TFM users', { cause: error });
  }
};

/**
 * Creates a mock user in the database for testing or development purposes.
 *
 * This function takes a `PortalUser` object with an additional `password` property,
 * generates a password hash and salt, and inserts the user into the 'users' collection
 * with default status and timezone values.
 *
 * @param user - The user object to be inserted, including a plaintext password.
 * @returns A promise that resolves to `true` if the user was successfully created.
 * @throws Throws an error if the user creation fails.
 */
export const createMockDataUser = async (user: PortalUser & { password: string }): Promise<boolean> => {
  try {
    const userCollection = await mongoDbClient.getCollection('users');
    const { password } = user;

    const { salt, hash } = generatePasswordHash(password);

    const insert = {
      ...user,
      salt,
      hash,
      'user-status': USER_STATUS.ACTIVE,
      timezone: TIMEZONE.DEFAULT,
    };

    await userCollection.insertOne(insert);

    console.info('\n\r✅ Successfully created user %s.\n\r', user.email);

    return true;
  } catch (error) {
    throw new Error(`Failed to create mock data user ${user.username} ${String(error)}`);
  }
};

/**
 * Generates a valid JSON Web Token (JWT) for a user with two-factor authentication (2FA).
 *
 * @param user - The user object containing necessary information for token generation.
 * @param sessionIdentifier - The session identifier associated with the user's session.
 * @returns A signed JWT representing the user's authenticated 2FA session.
 */
const issueValid2faJWT = (user: PortalUser, sessionIdentifier: string): string => {
  const { _id } = user;
  const payload = {
    sub: _id,
    sessionIdentifier,
    username: user.username,
    roles: user.roles,
    bank: user.bank,
    loginStatus: PORTAL_LOGIN_STATUS.VALID_2FA,
  };

  return jsonwebtoken.sign(payload, PRIV_KEY, { expiresIn: '12hr', algorithm: 'RS256' });
};

/**
 * Creates a user session for a successfully logged-in user, updating the session identifier in the database
 * and generating a valid JWT token for two-factor authentication (2FA).
 *
 * @param  user - The user object representing the successfully logged-in user.
 * @returns  A promise that resolves to a string containing the JWT token with "Bearer" prefix,
 *                           representing the user's authenticated 2FA session.
 * @throws  Throws an error if there is a failure in creating the user session.
 */
export const createLoggedInUserSession = async (user: PortalUser): Promise<string> => {
  try {
    const userCollection = await mongoDbClient.getCollection('users');
    const userFromDatabase = await userCollection.findOne({ username: { $eq: user.username } }, { collation: { locale: 'en', strength: 2 } });

    if (!userFromDatabase) {
      throw new Error('User not found');
    }

    const sessionIdentifier = crypto.randomBytes(32).toString('hex');
    const token = issueValid2faJWT(userFromDatabase, sessionIdentifier);
    await userCollection.updateOne({ _id: { $eq: userFromDatabase._id } }, { $set: { sessionIdentifier } });
    return `Bearer ${token}`;
  } catch (error) {
    throw new Error(`Failed to create logged in user session for user ${user.username} ${String(error)}`);
  }
};
