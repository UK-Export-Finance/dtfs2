import { BssEwcsDeal, FACILITY_TYPE, Facility, getTfmUkefDealId, TfmDeal, TfmFacility } from '@ukef/dtfs2-common';
import { ObjectId } from 'mongodb';
import MOCK_TFM_DEAL_BSS_EWCS_AIN_SUBMITTED from '../../../__mocks__/mock-TFM-deal-BSS-EWCS-AIN-submitted';
import { MOCK_FACILITIES } from '../../../__mocks__/mock-facilities';
import { MOCK_FACILITY_CATEGORIES } from '../../../__mocks__/mock-facility-categories';
import { ACCRUAL_SCHEDULE_TYPE_CODES, APIM_GIFT_INTEGRATION } from '../constants';
import { getDealTypeFlags } from './get-deal-type-flags';
import { getFacilityTypeFlags } from './get-facility-type-flags';
import { getGuaranteeFeePayableToUkef } from './get-guarantee-fee-payable-to-ukef';
import { getFeeFrequency } from './get-fee-frequency';
import { getFeeType } from './get-fee-type';
import { mapCoverPercentage } from './map-cover-percentage';
import { mapProductTypeCode } from './map-product-type-code';
import { getIndustryCode } from '../get-industry-code';
import { mapPartyUrns } from './map-party-urns';
import { mapOverview } from './map-overview';
import { mapFacilityAmount } from './map-overview/map-facility-amount';
import { mapRiskDetails } from './map-risk-details';
import { mapAccrualSchedules } from './map-accrual-schedules';
import { mapCounterparties } from './map-counterparties';
import { mapObligations } from './map-obligations';
import api from '../../../api';
import { createFacility } from '.';

const mockDeal = MOCK_TFM_DEAL_BSS_EWCS_AIN_SUBMITTED as unknown as TfmDeal;
const mockFacilitySnapshot = MOCK_FACILITIES[1] as unknown as Facility;

jest.mock('../../../api');

describe('createFacility', () => {
  const mockApi = jest.mocked(api) as jest.Mocked<typeof api>;
  let getUkefIndustryCodeByCompaniesHouseIndustryCodeSpy = jest.fn();

  const mockFacility: TfmFacility = {
    _id: new ObjectId(),
    facilitySnapshot: mockFacilitySnapshot,
    tfm: {
      exposurePeriodInMonths: 12,
      facilityGuaranteeDates: {
        guaranteeCommencementDate: '2024-01-01',
        guaranteeExpiryDate: '2025-01-01',
      },
      ukefExposure: 100000,
    },
  };

  const { facilitySnapshot, tfm } = mockFacility;

  const { type: facilityType } = facilitySnapshot;

  const mockUkefIndustryCode = '1003';

  const mockNewPartyUrnCreated = true;

  const { isBssEwcsDeal } = getDealTypeFlags(mockDeal.dealSnapshot.dealType);

  const { isBssFacility, isCashFacility, isContingentFacility, isEwcsFacility } = getFacilityTypeFlags(facilityType);

  const productTypeCode = mapProductTypeCode({
    isBssFacility,
    isCashFacility,
    isContingentFacility,
    isEwcsFacility,
  });

  const guaranteeFeePayableToUkef = getGuaranteeFeePayableToUkef({
    facilitySnapshot,
    isBssFacility,
    isCashFacility,
    isContingentFacility,
    isEwcsFacility,
  });

  const coverPercentage = mapCoverPercentage({
    facilitySnapshot,
    isBssFacility,
    isCashFacility,
    isContingentFacility,
    isEwcsFacility,
  });

  const facilityAmount = mapFacilityAmount({
    facilityAmount: facilitySnapshot.value,
    coverPercentage,
  });

  const params = {
    deal: mockDeal,
    facility: mockFacility,
    facilityCategories: MOCK_FACILITY_CATEGORIES,
    isBssEwcsDeal,
    newPartyUrnCreated: mockNewPartyUrnCreated,
  };

  beforeEach(() => {
    jest.resetAllMocks();

    // Arrange
    getUkefIndustryCodeByCompaniesHouseIndustryCodeSpy = jest.fn().mockResolvedValue({ ukefIndustryCode: mockUkefIndustryCode });
    mockApi.getUkefIndustryCodeByCompaniesHouseIndustryCode = getUkefIndustryCodeByCompaniesHouseIndustryCodeSpy;
  });

  it('should map TFM facility data to the format expected by APIM GIFT for facility creation', async () => {
    // Arrange
    params.deal = mockDeal;

    const partyUrns = mapPartyUrns({
      deal: mockDeal,
      isBssFacility,
      isCashFacility,
      isContingentFacility,
      isEwcsFacility,
    });

    // Act
    const result = await createFacility(params);

    // Assert
    const expiryDate = String(tfm.facilityGuaranteeDates?.guaranteeExpiryDate);

    const expected = {
      consumer: APIM_GIFT_INTEGRATION.CONSUMER,
      overview: mapOverview({
        currency: facilitySnapshot.currency.id,
        effectiveDate: String(tfm.facilityGuaranteeDates?.guaranteeCommencementDate),
        expiryDate,
        exporterPartyUrn: partyUrns.exporterPartyUrn,
        facilityAmount,
        facilityType,
        isCashFacility,
        isContingentFacility,
        monthsOfCover: tfm.exposurePeriodInMonths,
        productTypeCode,
        ukefFacilityId: String(facilitySnapshot.ukefFacilityId),
      }),
      accrualSchedules: mapAccrualSchedules({
        currency: facilitySnapshot.currency.id,
        dayCountBasis: Number(facilitySnapshot.dayCountBasis),
        expiryDate,
        feeFrequency: getFeeFrequency({ facilitySnapshot, isEwcsFacility }),
        feeType: getFeeType({ facilitySnapshot, isEwcsFacility }),
        guaranteeFeePayableToUkef,
        isCashFacility,
        isContingentFacility,
        isEwcsFacility,
      }),
      counterparties: mapCounterparties({
        isBssFacility,
        isCashFacility,
        isContingentFacility,
        isEwcsFacility,
        partyUrns,
      }),
      obligations: mapObligations({
        bssSubtypeName: isBssEwcsDeal ? String(facilitySnapshot.bondType) : undefined,
        currency: facilitySnapshot.currency.id,
        facilityAmount,
        isBssFacility,
        isCashFacility,
        isContingentFacility,
        isEwcsFacility,
      }),
      riskDetails: await mapRiskDetails({
        dealId: getTfmUkefDealId(mockDeal),
        ewcsSupplierType: String((mockDeal.dealSnapshot as BssEwcsDeal).submissionDetails['supplier-type']),
        exporterCreditRating: mockDeal.tfm.exporterCreditRating,
        facilityType,
        facilityCategories: MOCK_FACILITY_CATEGORIES,
        industryCode: getIndustryCode(mockDeal),
        isCashFacility,
        isContingentFacility,
        isEwcsFacility,
      }),
      delayCreation: mockNewPartyUrnCreated,
    };

    expect(result).toEqual(expected);
  });

  it.each([FACILITY_TYPE.CASH, FACILITY_TYPE.CONTINGENT])('should map a premium accrual schedule for a %s facility', async (type) => {
    // Arrange
    const facility: TfmFacility = {
      ...mockFacility,
      facilitySnapshot: { ...facilitySnapshot, type },
    };

    // Act
    const result = await createFacility({ ...params, facility });

    // Assert
    expect(result.accrualSchedules).toHaveLength(1);
    expect(result.accrualSchedules[0].accrualScheduleTypeCode).toEqual(ACCRUAL_SCHEDULE_TYPE_CODES.PREMIUM);
  });
});
