import { AxiosError, AxiosHeaders, HttpStatusCode } from 'axios';
import { estoreInternalServerError } from './estore-internal-server-error';

describe('estoreInternalServerError', () => {
  it('should return an object with status and message properties', () => {
    // Arrange
    const message = 'Mock error';

    // Act
    const result = estoreInternalServerError(message);

    // Assert
    expect(result).toHaveProperty('status');
    expect(result).toHaveProperty('data');
    expect(result.data).toHaveProperty('status');
    expect(result.data).toHaveProperty('message');
  });

  it('should set the status property to 500', () => {
    // Arrange
    const message = 'Mock error';

    // Act
    const result = estoreInternalServerError(message);

    // Assert
    expect(result.status).toEqual(HttpStatusCode.InternalServerError);
  });

  it('should set the data.status property to 500', () => {
    // Arrange
    const message = 'Mock error';

    // Act
    const result = estoreInternalServerError(message);

    // Assert
    expect(result.data.status).toEqual(HttpStatusCode.InternalServerError);
  });

  it('should return an object with an empty string as the message property', () => {
    // Arrange
    const message = '';

    // Act
    const result = estoreInternalServerError(message);

    // Assert
    expect(result.data.message).toStrictEqual('');
  });

  it('should return an object with an empty object as the message property', () => {
    // Arrange
    const message = {};

    // Act
    const result = estoreInternalServerError(message);

    // Assert
    expect(result.data.message).toStrictEqual({});
  });

  it('should return an object with an multidimensional properties as the message property', () => {
    // Arrange
    const message = {
      country: {
        name: 'UK',
        code: 'GB',
        county: {
          name: 'London',
          borough: {
            name: 'Westminster',
            park: {
              name: 'Hyde Park',
              ponds: {
                name: 'Serpentine',
                wildlife: {
                  name: 'Swans',
                },
              },
            },
          },
        },
      },
    };

    // Act
    const result = estoreInternalServerError(message);

    // Assert
    expect(result.data.message).toStrictEqual(message);
  });

  it('should return entire message', () => {
    // Arrange
    const error = 'a';
    const longMessage = error.repeat(5001);

    // Act
    const result = estoreInternalServerError(longMessage);

    // Assert
    expect(result.data.message).toStrictEqual(longMessage);
  });

  it('should omit Axios headers from returned error details', () => {
    // Arrange
    const config = { url: '/estore', headers: new AxiosHeaders({ 'x-api-key': 'test-key' }) };
    const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', config);

    // Act
    const result = estoreInternalServerError(error);

    // Assert
    const expected = { url: '/estore', code: 'ERR_BAD_REQUEST' };

    expect(result.data.message).toEqual(expect.objectContaining(expected));

    expect(JSON.stringify(result)).not.toContain('test-key');

    expect(error.config?.headers.get('x-api-key')).toBe('test-key');
  });
});
