import type { Currency } from '@ukef/dtfs2-common';
import { ACCRUAL_SCHEDULE_TYPE_CODES, APIM_GIFT_INTEGRATION } from '../../constants';
import { ApimAccrualSchedule } from '../../types';
import { mapDayBasisCode } from './map-day-basis-code';
import { mapFrequencyCode } from './map-frequency-code';
import { mapSpreadRate } from './map-spread-rate';
import { mapEwcsIndexRateCode } from './map-ewcs-index-rate-code';

const { DEFAULTS } = APIM_GIFT_INTEGRATION;

type MapAccrualSchedulesParams = {
  dayCountBasis: number;
  currency: Currency;
  expiryDate: string;
  feeFrequency: string;
  feeType: string;
  guaranteeFeePayableToUkef: string | null;
  isEwcsFacility: boolean;
  isCashFacility: boolean;
  isContingentFacility: boolean;
};

/**
 * Maps the facility "accrual schedules"
 * If the facility is Cash ot Contingent, the accrual schedule type code should be set to "Premium".
 * If the facility is EWCS, a second accrual schedule should be mapped.
 * @param params - The parameters required to map the accrual schedules, including:
 * @param {Currency} params.currency - The facility currency code, used for EWCS index rate mapping.
 * @param {number} params.dayCountBasis - The facility's day count basis, used to map to GIFT day basis code.
 * @param {string} params.expiryDate - The facility guarantee expiry date.
 * @param {string} params.feeFrequency - The facility's fee frequency, used to map to GIFT accrual frequency code.
 * @param {string} params.feeType - The facility's fee type, used to determine special handling for "At maturity" option.
 * @param {string | null} params.guaranteeFeePayableToUkef - The guarantee fee payable to UKEF, used as the spread rate in the accrual schedule
 * @param {boolean} params.isEwcsFacility - Flag indicating if the facility is an EWCS facility.
 * @param {boolean} params.isCashFacility - Flag indicating if the facility is a cash facility.
 * @param {boolean} params.isContingentFacility - Flag indicating if the facility is a contingent facility.
 * @returns {ApimAccrualSchedule[]} - Mapped accrual schedules for the APIM GIFT payload.
 */
export const mapAccrualSchedules = ({
  currency,
  dayCountBasis,
  expiryDate,
  feeFrequency,
  feeType,
  guaranteeFeePayableToUkef,
  isEwcsFacility,
  isCashFacility,
  isContingentFacility,
}: MapAccrualSchedulesParams): ApimAccrualSchedule[] => {
  const frequencyCode = mapFrequencyCode(feeFrequency, feeType);

  const schedule: ApimAccrualSchedule = {
    accrualScheduleTypeCode: ACCRUAL_SCHEDULE_TYPE_CODES.RETIRED_PREMIUM,
    accrualFrequencyCode: frequencyCode,
    accrualDayBasisCode: mapDayBasisCode(dayCountBasis),
    additionalRate: DEFAULTS.ACCRUAL_SCHEDULE.ADDITIONAL_RATE,
    baseRate: DEFAULTS.ACCRUAL_SCHEDULE.BASE_RATE,
    firstCycleAccrualEndDate: expiryDate,
    spreadRate: mapSpreadRate(guaranteeFeePayableToUkef),
  };

  let accrualSchedules: ApimAccrualSchedule[] = [schedule];

  if (isCashFacility || isContingentFacility) {
    schedule.accrualScheduleTypeCode = ACCRUAL_SCHEDULE_TYPE_CODES.PREMIUM;
  }

  if (isEwcsFacility) {
    accrualSchedules = [
      schedule,
      {
        ...schedule,
        accrualScheduleTypeCode: ACCRUAL_SCHEDULE_TYPE_CODES.CONTRACTUAL_INTEREST_INDEXED_FLOATING_RATE,
        indexRateCode: mapEwcsIndexRateCode({ currency, frequencyCode }),
      },
    ];
  }

  return accrualSchedules;
};
