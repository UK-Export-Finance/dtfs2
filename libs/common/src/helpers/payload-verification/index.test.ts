import zod from 'zod';
import { isVerifiedPayload } from '.';
import { isVerifiedPayloadByZod } from './is-verified-payload-by-zod';
import { isVerifiedPayloadByType } from './is-verified-payload-by-type';

jest.mock('./is-verified-payload-by-type', () => ({
  isVerifiedPayloadByType: jest.fn(),
}));

jest.mock('./is-verified-payload-by-zod', () => ({
  isVerifiedPayloadByZod: jest.fn(),
}));

describe('isVerifiedPayload', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('when a zod object is passed as a template', () => {
    it('should call isVerifiedPayloadByZod with the correct parameters', () => {
      // Arrange
      const payload = { name: 'First', age: 30 };
      const template = zod.object({ name: zod.string(), age: zod.number() });

      // Act
      isVerifiedPayload({ payload, template });

      // Assert
      expect(isVerifiedPayloadByZod).toHaveBeenCalledWith({ payload, template });
    });

    it('should not call isVerifiedPayloadByType', () => {
      // Arrange
      const payload = { name: 'First', age: 30 };
      const template = zod.object({ name: zod.string(), age: zod.number() });

      // Act
      isVerifiedPayload({ payload, template });

      // Assert
      expect(isVerifiedPayloadByType).not.toHaveBeenCalled();
    });

    it('should recognise a transformed zod schema', () => {
      // Arrange
      const payload = { name: 'First' };
      const template = zod.object({ name: zod.string() }).transform(({ name }) => ({ name: name.toUpperCase() }));

      // Act
      isVerifiedPayload({ payload, template });

      // Assert
      expect(isVerifiedPayloadByZod).toHaveBeenCalledWith({ payload, template });
      expect(isVerifiedPayloadByType).not.toHaveBeenCalled();
    });
  });

  describe('when a type object is passed as a template', () => {
    it('should call isVerifiedPayloadByType with the correct parameters', () => {
      // Arrange
      const payload = { name: 'First', age: 30 };
      const template = { name: 'string', age: 'number' };

      // Act
      isVerifiedPayload({ payload, template });

      // Assert
      expect(isVerifiedPayloadByType).toHaveBeenCalledWith({ payload, template });
    });

    it('should not call isVerifiedPayloadByZod', () => {
      // Arrange
      const payload = { name: 'First', age: 30 };
      const template = { name: 'string', age: 'number' };

      // Act
      isVerifiedPayload({ payload, template });

      // Assert
      expect(isVerifiedPayloadByZod).not.toHaveBeenCalled();
    });
  });
});
