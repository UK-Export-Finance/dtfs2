import { FACILITY_STAGE, FACILITY_TYPE } from '@ukef/dtfs2-common';
import { FIELD_NAMES } from '@ukef/portal-ui/server/constants';
import { generateFiltersArray, submissionTypeFilters } from '@ukef/portal-ui/server/controllers/dashboard/filters/generate-template-filters';
import { typeFilters, facilitiesTemplateFilters, createdByYouFilter, stageFilters } from './template-filters';

jest.mock('@ukef/dtfs2-common', () => ({
  ...jest.requireActual('@ukef/dtfs2-common'),
  isTfmDealCancellationFeatureFlagEnabled: jest.fn(() => false),
}));

describe('controllers/dashboard/facilities - template-filters', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('typeFilters', () => {
    it('should return generateFiltersArray with all possible `product` field inputs', () => {
      const mockSubmittedFilters = {};

      const result = typeFilters(mockSubmittedFilters);

      const expectedFieldName = FIELD_NAMES.FACILITY.TYPE;

      const expectedFieldInputs = [
        { text: FACILITY_TYPE.CASH, value: FACILITY_TYPE.CASH },
        { text: FACILITY_TYPE.CONTINGENT, value: FACILITY_TYPE.CONTINGENT },
        { text: FACILITY_TYPE.BOND, value: FACILITY_TYPE.BOND },
        { text: FACILITY_TYPE.LOAN, value: FACILITY_TYPE.LOAN },
      ];

      const expected = generateFiltersArray(expectedFieldName, expectedFieldInputs, mockSubmittedFilters);

      expect(result).toEqual(expected);
    });
  });

  describe('stageFilters', () => {
    it('should return generateFiltersArray with all possible `facility stage` field inputs', () => {
      const mockSubmittedFilters = { stage: [FACILITY_STAGE.RISK_EXPIRED] };

      const result = stageFilters(mockSubmittedFilters);

      const expectedFieldName = FIELD_NAMES.FACILITY.STAGE;

      const expectedFieldInputs = [
        {
          text: FACILITY_STAGE.ISSUED,
          value: FACILITY_STAGE.ISSUED,
        },
        {
          text: FACILITY_STAGE.UNISSUED,
          value: FACILITY_STAGE.UNISSUED,
        },
        {
          text: FACILITY_STAGE.RISK_EXPIRED,
          value: FACILITY_STAGE.RISK_EXPIRED,
        },
        {
          text: FACILITY_STAGE.ABANDONED,
          value: FACILITY_STAGE.ABANDONED,
        },
      ];

      const expected = generateFiltersArray(expectedFieldName, expectedFieldInputs, mockSubmittedFilters);

      expect(result).toEqual(expected);
    });
  });

  describe('facilitiesTemplateFilters', () => {
    it('should return an object of all filters', () => {
      const result = facilitiesTemplateFilters();

      const expected = {
        createdBy: createdByYouFilter({}),
        type: typeFilters({}),
        'deal.submissionType': submissionTypeFilters(`deal.${FIELD_NAMES.DEAL.SUBMISSION_TYPE}`, {}),
        stage: stageFilters({}),
      };

      expect(result).toEqual(expected);
    });
  });
});
