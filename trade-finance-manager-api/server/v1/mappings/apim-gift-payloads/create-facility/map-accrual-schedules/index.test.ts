import { CURRENCY } from '@ukef/dtfs2-common';
import { ACCRUAL_SCHEDULE_TYPE_CODES, APIM_GIFT_INTEGRATION } from '../../constants';
import { mapDayBasisCode } from './map-day-basis-code';
import { mapFrequencyCode } from './map-frequency-code';
import { mapSpreadRate } from './map-spread-rate';
import { mapAccrualSchedules } from '.';
import { mapEwcsIndexRateCode } from './map-ewcs-index-rate-code';

const { DEFAULTS } = APIM_GIFT_INTEGRATION;

describe('mapAccrualSchedules', () => {
  // Arrange
  const currency = CURRENCY.GBP;
  const dayCountBasis = 360;
  const expiryDate = '2026-12-31';
  const feeFrequency = 'Monthly';
  const feeType = 'At maturity';
  const guaranteeFeePayableToUkef = '7.0200%';

  const baseParams = {
    currency,
    dayCountBasis,
    expiryDate,
    feeFrequency,
    feeType,
    guaranteeFeePayableToUkef,
    isCashFacility: false,
    isContingentFacility: false,
    isEwcsFacility: false,
  };

  const baseExpectedSchedule = {
    accrualScheduleTypeCode: ACCRUAL_SCHEDULE_TYPE_CODES.RETIRED_PREMIUM,
    accrualFrequencyCode: mapFrequencyCode(feeFrequency, feeType),
    accrualDayBasisCode: mapDayBasisCode(dayCountBasis),
    additionalRate: DEFAULTS.ACCRUAL_SCHEDULE.ADDITIONAL_RATE,
    baseRate: DEFAULTS.ACCRUAL_SCHEDULE.BASE_RATE,
    firstCycleAccrualEndDate: expiryDate,
    spreadRate: mapSpreadRate(guaranteeFeePayableToUkef),
  };

  describe('when isEwcsFacility is false', () => {
    it('should return an array with a mapped accrual schedule', () => {
      // Arrange
      const isEwcsFacility = false;

      // Act
      const result = mapAccrualSchedules({
        ...baseParams,
        isEwcsFacility,
      });

      // Assert
      const expected = [baseExpectedSchedule];

      expect(result).toEqual(expected);
    });
  });

  describe('when isEwcsFacility is true', () => {
    it('should return an array with 2 accrual schedules, only 1 containing indexRateCode', () => {
      // Arrange
      const isEwcsFacility = true;

      // Act
      const result = mapAccrualSchedules({
        ...baseParams,
        isEwcsFacility,
      });

      // Assert
      const frequencyCode = mapFrequencyCode(feeFrequency, feeType);

      const expectedIndexRateCode = mapEwcsIndexRateCode({ currency, frequencyCode });

      const expected = [
        baseExpectedSchedule,
        {
          ...baseExpectedSchedule,
          accrualScheduleTypeCode: ACCRUAL_SCHEDULE_TYPE_CODES.CONTRACTUAL_INTEREST_INDEXED_FLOATING_RATE,
          indexRateCode: expectedIndexRateCode,
        },
      ];

      expect(result).toEqual(expected);
    });
  });

  describe('when isCashFacility is true', () => {
    // Arrange
    const params = {
      ...baseParams,
      isCashFacility: true,
    };

    const baseExpected = {
      ...baseExpectedSchedule,
      accrualScheduleTypeCode: ACCRUAL_SCHEDULE_TYPE_CODES.PREMIUM,
    };

    it('should return a premium accrual schedule when isEwcsFacility is false', () => {
      // Act
      const result = mapAccrualSchedules({ ...params, isEwcsFacility: false });

      // Assert
      const expected = [baseExpected];

      expect(result).toEqual(expected);
    });

    it('should also return an indexed interest schedule when isEwcsFacility is true', () => {
      // Act
      const result = mapAccrualSchedules({ ...params, isEwcsFacility: true });

      // Assert
      const expected = [
        baseExpected,
        {
          ...baseExpected,
          accrualScheduleTypeCode: ACCRUAL_SCHEDULE_TYPE_CODES.CONTRACTUAL_INTEREST_INDEXED_FLOATING_RATE,
          indexRateCode: mapEwcsIndexRateCode({ currency, frequencyCode: mapFrequencyCode(feeFrequency, feeType) }),
        },
      ];

      expect(result).toEqual(expected);
    });
  });

  describe('when isContingentFacility is true', () => {
    // Arrange
    const params = {
      ...baseParams,
      isContingentFacility: true,
    };
    const premiumSchedule = {
      ...baseExpectedSchedule,
      accrualScheduleTypeCode: ACCRUAL_SCHEDULE_TYPE_CODES.PREMIUM,
    };

    it('should return a premium accrual schedule when isEwcsFacility is false', () => {
      // Act
      const result = mapAccrualSchedules({ ...params, isEwcsFacility: false });

      // Assert
      const expected = [premiumSchedule];

      expect(result).toEqual(expected);
    });

    it('should also return an indexed interest schedule when isEwcsFacility is true', () => {
      // Act
      const result = mapAccrualSchedules({ ...params, isEwcsFacility: true });

      // Assert
      const expected = [
        premiumSchedule,
        {
          ...premiumSchedule,
          accrualScheduleTypeCode: ACCRUAL_SCHEDULE_TYPE_CODES.CONTRACTUAL_INTEREST_INDEXED_FLOATING_RATE,
          indexRateCode: mapEwcsIndexRateCode({ currency, frequencyCode: mapFrequencyCode(feeFrequency, feeType) }),
        },
      ];

      expect(result).toEqual(expected);
    });
  });
});
