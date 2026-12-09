import { Currency, FeeRecordStatus, REGEX } from '@ukef/dtfs2-common';
import { PremiumPaymentsTableCheckboxId } from '@tfm-ui/types/premium-payments-table-checkbox-id';

export const getPremiumPaymentsCheckboxIdsFromObjectKeys = (object: object): PremiumPaymentsTableCheckboxId[] =>
  Object.keys(object).filter((key) => REGEX.PREMIUM_PAYMENTS_TABLE_CHECKBOX_ID.test(key)) as PremiumPaymentsTableCheckboxId[];

export const getFeeRecordStatusFromPremiumPaymentsCheckboxId = (checkboxId: PremiumPaymentsTableCheckboxId): FeeRecordStatus => {
  const { status } = REGEX.FEE_RECORD_STATUS_WITHIN_CHECKBOX_ID.exec(checkboxId)!.groups!;
  return status as FeeRecordStatus;
};

export const getFeeRecordPaymentCurrencyFromPremiumPaymentsCheckboxId = (checkboxId: PremiumPaymentsTableCheckboxId): Currency => {
  const { currency } = REGEX.CURRENCY.exec(checkboxId)!.groups!;
  return currency as Currency;
};

export const getFeeRecordIdsFromPremiumPaymentsCheckboxIds = (checkboxIds: PremiumPaymentsTableCheckboxId[]): number[] =>
  checkboxIds.reduce((ids, checkboxId) => {
    const { commaSeparatedIds } = REGEX.COMMA_SEPARATED_IDS.exec(checkboxId)!.groups!;

    const newIds = commaSeparatedIds.split(',').map((id) => parseInt(id, 10));
    return [...ids, ...newIds];
  }, [] as number[]);
