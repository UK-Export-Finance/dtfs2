import { afterAll } from '@jest/globals';
import { anEntraIdUser } from '@ukef/test-helpers';
import { EntraIdUser } from '@ukef/types';
import { timezone } from '@ukef/helpers';
import { ENTRA_ID_USER_TO_UPSERT_TFM_USER_REQUEST_SCHEMA } from './entra-id-user-to-upsert-tfm-user-request.schema';

describe('ENTRA_ID_USER_TO_TFM_UPSERT_REQUEST_SCHEMA', () => {
  beforeAll(() => {
    jest.useFakeTimers();
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  describe('when provided a valid entra id user', () => {
    const request = anEntraIdUser();
    itShouldReturnAValidUpsertTfmUserRequest(request);

    it('generates the login timestamp but strips it from the upsert request', () => {
      const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(1234567890123);

      const result = ENTRA_ID_USER_TO_UPSERT_TFM_USER_REQUEST_SCHEMA.parse(request);

      expect(nowSpy).toHaveBeenCalled();
      expect(result).not.toHaveProperty('lastLogin');
      nowSpy.mockRestore();
    });
  });

  describe('when provided a valid entra id user with extra fields', () => {
    const request = { ...anEntraIdUser(), extraField: 'extra-field' };
    itShouldReturnAValidUpsertTfmUserRequest(request);
  });

  describe('when provided a lowercase email address', () => {
    const request = { ...anEntraIdUser(), verified_primary_email: ['test@ukexportfinance.gov.uk'] };
    itShouldReturnAValidUpsertTfmUserRequest(request);
  });

  describe('when provided an uppercase email address', () => {
    const request = { ...anEntraIdUser(), verified_primary_email: ['Test@ukexportfinance.gov.uk'] };
    itShouldReturnAValidUpsertTfmUserRequest(request);
  });

  describe('when provided with an empty entra id user', () => {
    const request = {};
    itShouldThrowAnError(request);
  });

  describe('when provided with a invalid entra id user with missing fields', () => {
    const { roles: theRoles, ...request } = anEntraIdUser();
    itShouldThrowAnError(request);
  });

  describe('when provided an invalid entra id user with incorrect fields', () => {
    const request = { ...anEntraIdUser(), roles: 1 };
    itShouldThrowAnError(request);
  });

  describe('when no email is provided', () => {
    const request = { ...anEntraIdUser(), verified_primary_email: undefined };
    itShouldThrowAnError(request);
  });
});

function itShouldReturnAValidUpsertTfmUserRequest(request: EntraIdUser) {
  it('should return a valid user upsert request', () => {
    const result = ENTRA_ID_USER_TO_UPSERT_TFM_USER_REQUEST_SCHEMA.parse(request);

    expect(result).toEqual({
      azureOid: request.oid,
      email: request.verified_primary_email[0]?.toLowerCase(),
      username: request.verified_primary_email[0]?.toLowerCase(),
      teams: request.roles,
      timezone,
      firstName: request.given_name,
      lastName: request.family_name,
    });
  });
}

function itShouldThrowAnError(request: unknown) {
  it('should throw an error', () => {
    expect(() => ENTRA_ID_USER_TO_UPSERT_TFM_USER_REQUEST_SCHEMA.parse(request)).toThrow();
  });
}
