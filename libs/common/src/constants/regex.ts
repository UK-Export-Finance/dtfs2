import { CURRENCY_REGEX, CURRENCY_REGEX_GROUP } from './currency';
import { FEE_RECORD_STATUS } from './fee-record-status';
import { KEYING_SHEET_ROW_STATUS } from './keying-sheet-row-status';

export const CURRENCY_NUMBER_REGEX = /^\d+(\.\d{1,2})?$/;

/**
 * Regular expression for validating currency numbers with optional thousands separators.
 * Matches numbers with optional commas as thousand separators and up to 2 decimal places.
 * Examples: "1234", "1,234", "1,234.56"
 */
export const MONETARY_VALUE_WITH_OPTIONAL_THOUSANDS_SEPARATORS_REGEX = /^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/;

/**
 * Regular expression for validating a string,
 * that contains only alphanumeric characters, hyphens, and underscores.
 * Examples: "abc123", "abc-123", "abc_123"
 */
export const NEW_LINE_AND_PUNCTUATION_REGEX = /[^a-zA-Z0-9_-]/g;

const COMMA_SEPARATED_IDS_GROUP = `(?<commaSeparatedIds>(\\d+,?)+)`;
const FEE_RECORD_STATUS_GROUP = `(?<status>${Object.values(FEE_RECORD_STATUS).join('|')})`;
const KEYING_SHEET_ROW_STATUS_GROUP = `(?<status>${Object.values(KEYING_SHEET_ROW_STATUS).join('|')})`;

export const REGEX = {
  CURRENCY: CURRENCY_REGEX,

  /**
   * Captures comma-separated fee record IDs, such as `1,27,314`.
   */
  COMMA_SEPARATED_IDS: new RegExp(COMMA_SEPARATED_IDS_GROUP),

  /**
   * Captures the complete fee record status at the end of a checkbox ID.
   * For example, `status-TO_DO_AMENDED` captures `TO_DO_AMENDED`.
   */
  FEE_RECORD_STATUS_WITHIN_CHECKBOX_ID: new RegExp(`status-${FEE_RECORD_STATUS_GROUP}$`),

  /**
   * Matches a premium payments checkbox ID and captures its IDs, currency and status.
   * For example, `feeRecordIds-1,2-reportedPaymentsCurrency-GBP-status-TO_DO`.
   */
  PREMIUM_PAYMENTS_TABLE_CHECKBOX_ID: new RegExp(
    `feeRecordIds-${COMMA_SEPARATED_IDS_GROUP}-reportedPaymentsCurrency-${CURRENCY_REGEX_GROUP}-status-${FEE_RECORD_STATUS_GROUP}$`,
  ),

  /**
   * Captures a fee record ID in an edit payments checkbox ID, such as `feeRecordId-7`.
   */
  EDIT_PAYMENTS_TABLE_CHECKBOX_ID: /feeRecordId-(?<id>\d+)/,

  /**
   * Captures a four- to ten-digit premium payments facility ID in a query string.
   */
  PREMIUM_PAYMENTS_FACILITY_ID_QUERY: /premiumPaymentsFacilityId=(?<premiumPaymentsFacilityId>\d{4,10})/,

  /**
   * Captures the fee record ID and status in a keying sheet checkbox ID.
   */
  KEYING_SHEET_ROW_CHECKBOX_ID: new RegExp(`feeRecordId-(?<id>\\d+,?)-status-${KEYING_SHEET_ROW_STATUS_GROUP}`),
};
