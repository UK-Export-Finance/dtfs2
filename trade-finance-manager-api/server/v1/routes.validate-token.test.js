const crypto = require('crypto');
const express = require('express');
const jwt = require('jsonwebtoken');
const passport = require('passport');
const request = require('supertest');
const userController = require('./controllers/user/user.controller');

describe('GET /validate', () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const previousKey = process.env.JWT_VALIDATING_KEY;
  const user = { _id: 'user-id', username: 'test-user', sessionIdentifier: 'session-id' };
  let app;
  let findByUsername;

  beforeAll(() => {
    process.env.JWT_VALIDATING_KEY = Buffer.from(publicKey.export({ type: 'spki', format: 'pem' })).toString('base64');
    findByUsername = jest.spyOn(userController, 'findByUsername').mockImplementation((_username, callback) => callback(null, user));
    require('./controllers/user/passport')(passport);
    const { authRouter } = require('./routes');
    app = express();
    app.use(passport.initialize());
    app.use(authRouter);
  });

  afterAll(() => {
    findByUsername.mockRestore();

    if (previousKey === undefined) {
      delete process.env.JWT_VALIDATING_KEY;
    } else {
      process.env.JWT_VALIDATING_KEY = previousKey;
    }
  });

  const token = (sessionIdentifier, expiresIn) => jwt.sign({ username: user.username, sessionIdentifier }, privateKey, { algorithm: 'RS256', expiresIn });

  it('should accept a valid TFM token', async () => {
    const response = await request(app)
      .get('/validate')
      .set('Authorization', `Bearer ${token(user.sessionIdentifier, '1h')}`);

    expect(response.status).toEqual(204);
  });

  it('should reject an expired token', async () => {
    const response = await request(app)
      .get('/validate')
      .set('Authorization', `Bearer ${token(user.sessionIdentifier, '-1s')}`);

    expect(response.status).toEqual(401);
  });

  it('should reject a token for a revoked session', async () => {
    const response = await request(app)
      .get('/validate')
      .set('Authorization', `Bearer ${token('old-session', '1h')}`);

    expect(response.status).toEqual(401);
  });
});
