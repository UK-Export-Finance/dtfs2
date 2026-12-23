const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { HttpStatusCode } = require('axios');
const { API_ERROR_CODE } = require('@ukef/dtfs2-common');

jest.mock('../cron-scheduler-jobs', () => ({ cronSchedulerJobs: [] }));

describe('GET /v1/validate', () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });

  const previousEnvironment = {
    JWT_VALIDATING_KEY: process.env.JWT_VALIDATING_KEY,
    TFM_API_KEY: process.env.TFM_API_KEY,
    RATE_LIMIT_THRESHOLD: process.env.RATE_LIMIT_THRESHOLD,
    MAINTENANCE_ACTIVE: process.env.MAINTENANCE_ACTIVE,
  };

  const apiKey = 'test-api-key';

  const user = { _id: 'user-id', username: 'test-user', sessionIdentifier: 'session-id' };

  let app;
  let findByUsername;

  beforeAll(() => {
    process.env.JWT_VALIDATING_KEY = Buffer.from(publicKey.export({ type: 'spki', format: 'pem' })).toString('base64');
    process.env.TFM_API_KEY = apiKey;
    process.env.RATE_LIMIT_THRESHOLD = '100';
    process.env.MAINTENANCE_ACTIVE = 'false';

    jest.isolateModules(() => {
      // These modules read environment variables during initialization.
      const userController = jest.requireActual('./controllers/user/user.controller');

      findByUsername = jest.spyOn(userController, 'findByUsername').mockImplementation((_username, callback) => callback(null, user));

      const { generateApp } = jest.requireActual('../generateApp');

      app = generateApp();
    });
  });

  beforeEach(() => {
    findByUsername.mockClear();
  });

  afterAll(() => {
    findByUsername.mockRestore();

    Object.entries(previousEnvironment).forEach(([key, value]) => {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    });
  });

  const token = (sessionIdentifier, expiresIn) => jwt.sign({ username: user.username, sessionIdentifier }, privateKey, { algorithm: 'RS256', expiresIn });

  it('should accept a valid TFM token', async () => {
    // Arrange & Act
    const response = await request(app)
      .get('/v1/validate')
      .set('x-api-key', apiKey)
      .set('Authorization', `Bearer ${token(user.sessionIdentifier, '1h')}`);

    // Assert
    expect(response.status).toEqual(HttpStatusCode.NoContent);
  });

  it('should reject an expired token', async () => {
    // Arrange & Act
    const response = await request(app)
      .get('/v1/validate')
      .set('x-api-key', apiKey)
      .set('Authorization', `Bearer ${token(user.sessionIdentifier, '-1s')}`);

    // Assert
    expect(response.status).toEqual(HttpStatusCode.Unauthorized);
    expect(response.body).toEqual({ code: API_ERROR_CODE.TFM_TOKEN_REJECTED });
  });

  it('should reject a token for a revoked session', async () => {
    // Arrange & Act
    const response = await request(app)
      .get('/v1/validate')
      .set('x-api-key', apiKey)
      .set('Authorization', `Bearer ${token('old-session', '1h')}`);

    // Assert
    expect(response.status).toEqual(HttpStatusCode.Unauthorized);
    expect(response.body).toEqual({ code: API_ERROR_CODE.TFM_TOKEN_REJECTED });
  });

  it('should identify a missing bearer token as a JWT rejection', async () => {
    // Act
    const response = await request(app).get('/v1/validate').set('x-api-key', apiKey);

    // Assert
    expect(response.status).toEqual(HttpStatusCode.Unauthorized);
    expect(response.body).toEqual({ code: API_ERROR_CODE.TFM_TOKEN_REJECTED });
  });

  it.each([undefined, 'wrong-api-key'])('should reject a missing or invalid API key without reporting JWT rejection: %s', async (key) => {
    // Arrange
    const validationRequest = request(app)
      .get('/v1/validate')
      .set('Authorization', `Bearer ${token(user.sessionIdentifier, '1h')}`);

    if (key) {
      validationRequest.set('x-api-key', key);
    }

    // Act
    const response = await validationRequest;

    // Assert
    expect(response.status).toEqual(HttpStatusCode.Unauthorized);
    expect(response.body.code).not.toEqual(API_ERROR_CODE.TFM_TOKEN_REJECTED);
    expect(findByUsername).not.toHaveBeenCalled();
  });

  it('should report a user lookup failure as a server error rather than a rejected token', async () => {
    // Arrange
    findByUsername.mockImplementationOnce((_username, callback) => callback(new Error('User lookup failed')));

    // Act
    const response = await request(app)
      .get('/v1/validate')
      .set('x-api-key', apiKey)
      .set('Authorization', `Bearer ${token(user.sessionIdentifier, '1h')}`);

    // Assert
    expect(response.status).toEqual(HttpStatusCode.InternalServerError);
    expect(response.body.code).not.toEqual(API_ERROR_CODE.TFM_TOKEN_REJECTED);
  });

  it('should report a rejected user lookup promise as a server error rather than hanging', async () => {
    // Arrange
    findByUsername.mockImplementationOnce(() => Promise.reject(new Error('Database unavailable')));

    // Act
    const response = await request(app)
      .get('/v1/validate')
      .set('x-api-key', apiKey)
      .set('Authorization', `Bearer ${token(user.sessionIdentifier, '1h')}`);

    // Assert
    expect(response.status).toEqual(HttpStatusCode.InternalServerError);
    expect(response.body.code).not.toEqual(API_ERROR_CODE.TFM_TOKEN_REJECTED);
  });
});
