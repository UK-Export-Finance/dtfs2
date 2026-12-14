import { escapeRegExp } from 'lodash';
import { FEE_RECORD_STATUS } from '../fee-record-status';
import { KEYING_SHEET_ROW_STATUS } from '../keying-sheet-row-status';

const FEE_RECORD_STATUS_GROUP = `(?<status>${Object.values(FEE_RECORD_STATUS).join('|')})`;
const KEYING_SHEET_ROW_STATUS_GROUP = `(?<status>${Object.values(KEYING_SHEET_ROW_STATUS).join('|')})`;

/**
 * Matches a mock SSO account link beginning with the given literal email address.
 * @param email - Account email address.
 * @returns A regex matching the account email followed by its display name.
 */
export const SSO_ACCOUNT_PICKER_EMAIL = (email: string): RegExp => new RegExp(`^\\s*${escapeRegExp(email)} \\(`);

/**
 * Named capture group pattern matching one or more comma-separated numeric IDs.
 * Intended to be embedded within other regex patterns.
 *
 * Examples:
 * - `1` (single ID)
 * - `1,2,3` (multiple comma-separated IDs)
 *
 * Does not match:
 * - `1, 2` (space after comma is not matched by the digit/comma group)
 */
export const COMMA_SEPARATED_IDS_REGEX_GROUP = `(?<commaSeparatedIds>(\\d+,?)+)`;

/**
 * Compiled regex from {@link COMMA_SEPARATED_IDS_REGEX_GROUP}.
 *
 * Examples:
 * - `1,2,3` (captured in the `commaSeparatedIds` group)
 *
 * Does not match:
 * - `` (empty string, requires at least one digit)
 */
export const COMMA_SEPARATED_IDS = new RegExp(COMMA_SEPARATED_IDS_REGEX_GROUP);

/**
 * Fee record status in a checkbox ID.
 *
 * Captures a known status in the `status` group after `status-`, anchored at the end.
 *
 * Examples:
 * - `status-TO_DO` → group `TO_DO` ✓
 * - `status-TO_DO_AMENDED` → group `TO_DO_AMENDED` ✓
 * - `status-TO_DO_EXTRA` → no match ✗
 */
export const FEE_RECORD_STATUS_WITHIN_CHECKBOX_ID = new RegExp(`status-${FEE_RECORD_STATUS_GROUP}$`);

/**
 * Premium payments checkbox ID.
 *
 * Matches fee record IDs, a currency and a known status, anchored at the end.
 * Captures the IDs, currency and status in named groups; the pattern is not anchored at the start.
 * The examples use a currency group matching `GBP`.
 *
 * Examples:
 * - `feeRecordIds-1,2-reportedPaymentsCurrency-GBP-status-TO_DO` → match ✓
 * - `feeRecordIds-1-reportedPaymentsCurrency-GBP-status-UNKNOWN` → no match ✗
 *
 * @param currencyGroup - Named currency capture group.
 * @returns A regex matching the checkbox ID at the end of a string.
 */
export const PREMIUM_PAYMENTS_TABLE_CHECKBOX_ID = (currencyGroup: string): RegExp =>
  new RegExp(`feeRecordIds-${COMMA_SEPARATED_IDS_REGEX_GROUP}-reportedPaymentsCurrency-${currencyGroup}-status-${FEE_RECORD_STATUS_GROUP}$`);

/**
 * Keying sheet checkbox ID.
 *
 * Captures one or more digits, optionally followed by a comma, in the `id` group and a known
 * status in the `status` group. The pattern is not anchored.
 *
 * Examples:
 * - `feeRecordId-7-status-DONE` → groups `7` and `DONE` ✓
 * - `feeRecordId-12-status-DONE` → groups `12` and `DONE` ✓
 * - `feeRecordId-7-status-UNKNOWN` → no match ✗
 */
export const KEYING_SHEET_ROW_CHECKBOX_ID = new RegExp(`feeRecordId-(?<id>\\d+,?)-status-${KEYING_SHEET_ROW_STATUS_GROUP}`);

/**
 * Factory function that builds a regex matching one of the given status values
 * immediately preceded by `status-` and anchored to the end of the string.
 * The surrounding `status-` prefix and end anchor prevent a longer status (e.g.
 * `TO_DO_AMENDED`) from being incorrectly matched as a shorter one (e.g. `TO_DO`).
 *
 * Examples:
 * - `createFeeRecordStatusRegex(['TO_DO', 'DONE'])` matches `...-status-TO_DO`
 *
 * Does not match:
 * - `...-status-TO_DO_AMENDED` when only `TO_DO` is a valid status value
 *
 * @param statusValues - The status values to match (e.g. `Object.values(FEE_RECORD_STATUS)`)
 * @returns A regex with a named `status` capture group
 */
export const createFeeRecordStatusRegex = (statusValues: string[]): RegExp => {
  const statusGroup = `(?<status>${statusValues.join('|')})`;
  return new RegExp(`status-${statusGroup}$`);
};

/**
 * Matches an edit payments table checkbox ID and captures the fee record ID.
 *
 * Examples:
 * - `feeRecordId-123` (captures `id` as `123`)
 *
 * Does not match:
 * - `feeRecordId-` (no digits present)
 */
export const EDIT_PAYMENTS_TABLE_CHECKBOX_ID = /feeRecordId-(?<id>\d+)/;

/**
 * Matches a `premiumPaymentsFacilityId` query parameter and captures its value.
 * The value must be between 4 and 10 digits long.
 *
 * Examples:
 * - `premiumPaymentsFacilityId=1234567890` (captures `premiumPaymentsFacilityId` as `1234567890`)
 *
 * Does not match:
 * - `premiumPaymentsFacilityId=123` (fewer than 4 digits)
 */
export const PREMIUM_PAYMENTS_FACILITY_ID_QUERY = /premiumPaymentsFacilityId=(?<premiumPaymentsFacilityId>\d{4,10})/;

/**
 * Factory function that builds a regex matching a keying sheet row checkbox ID,
 * capturing the fee record ID and status.
 *
 * Examples:
 * - `createKeyingSheetRowCheckboxIdRegex(['TO_DO', 'DONE'])` matches
 *   `feeRecordId-123-status-TO_DO` (captures `id` as `123` and `status` as `TO_DO`)
 *
 * Does not match:
 * - `feeRecordId-123-status-UNKNOWN` when `UNKNOWN` is not in `statusValues`
 *
 * @param statusValues - The status values to match (e.g. `Object.values(KEYING_SHEET_ROW_STATUS)`)
 * @returns A regex with named `id` and `status` capture groups
 */
export const createKeyingSheetRowCheckboxIdRegex = (statusValues: string[]): RegExp => {
  const statusGroup = `(?<status>${statusValues.join('|')})`;
  return new RegExp(`feeRecordId-(?<id>\\d+,?)-status-${statusGroup}`);
};

/**
 * Factory function that builds a regex matching a premium payments table checkbox ID,
 * combining comma-separated IDs, a currency, and a fee record status into a single pattern.
 *
 * Examples:
 * - `createPremiumPaymentsTableCheckboxIdRegex(COMMA_SEPARATED_IDS_REGEX_GROUP, CURRENCY_REGEX_GROUP, '(?<status>TO_DO|DONE)')`
 *   matches `feeRecordIds-1,2-reportedPaymentsCurrency-GBP-status-TO_DO`
 *
 * Does not match:
 * - A string missing any of the `feeRecordIds-`, `-reportedPaymentsCurrency-`, or `-status-` segments
 *
 * @param commaSeparatedIdsGroup - Regex group matching comma-separated fee record IDs
 * @param currencyRegexGroup - Regex group matching a currency code
 * @param feeRecordStatusGroup - Regex group matching a fee record status
 * @returns A regex combining all three groups into the full checkbox ID pattern
 */
export const createPremiumPaymentsTableCheckboxIdRegex = (commaSeparatedIdsGroup: string, currencyRegexGroup: string, feeRecordStatusGroup: string): RegExp =>
  new RegExp(`feeRecordIds-${commaSeparatedIdsGroup}-reportedPaymentsCurrency-${currencyRegexGroup}-status-${feeRecordStatusGroup}$`);

/**
 * Compiles a currency capture group, such as `(?<currency>GBP|USD)`.
 * @param group - Currency capture group pattern.
 * @returns A regex matching the currency group.
 */
export const CURRENCY = (group: string): RegExp => new RegExp(group);

/**
 * Matches an Excel cell address and captures its column and row.
 *
 * Examples: `AB12` matches with groups `AB` and `12`; `12AB` does not.
 */
export const CELL_ADDRESS = /^([A-Z]+)(\d+)$/;

/**
 * Matches an allowed file extension at the end of a filename.
 *
 * Examples: `.pdf` matches when `pdf` is allowed; `.PDF` does not.
 *
 * @param formats - Allowed file extensions.
 * @returns Case-sensitive extension pattern.
 */
export const FILE_EXTENSION = (formats: string[]): RegExp => new RegExp(`\\.(${formats.join('|')})$`);

/**
 * Matches a nonempty filename followed by an allowed extension.
 *
 * Examples: `file.pdf` matches when `pdf` is allowed; `.pdf` does not.
 *
 * @param formats - Allowed file extensions.
 * @returns Case-sensitive filename pattern.
 */
export const FILE_NAME = (formats: string[]): RegExp => new RegExp(`.+\\.(${formats.join('|')})$`);

/**
 * Fileshare final path component.
 *
 * Matches the final slash and path component, including an optional trailing slash.
 *
 * Examples:
 * - `folder/child/` → match `/child/` ✓
 * - `folder` → no match ✗
 */
export const FILESHARE_FINAL_PATH_COMPONENT = /(\/[^/]*)\/?$/;

/**
 * Filename extension segments.
 *
 * Matches each dot followed by one or more characters other than a dot or slash.
 *
 * Examples:
 * - `file.tar.gz` → matches `.tar` and `.gz` ✓
 * - `filename` → no match ✗
 */
export const FILENAME_EXTENSION_SEGMENTS = /\.[^/.]+/g;

/**
 * Filename extension suffix.
 *
 * Matches the final dot followed by one or more characters other than a dot or slash.
 *
 * Examples:
 * - `file.tar.gz` → match `.gz` ✓
 * - `filename` → no match ✗
 */
export const FILENAME_EXTENSION_SUFFIX = /\.[^/.]+$/;

/**
 * Uploaded file extension.
 *
 * Matches the final dot and any following non-dot characters, including an empty extension.
 *
 * Examples:
 * - `file.pdf` → match `.pdf` ✓
 * - `filename` → no match ✗
 */
export const UPLOAD_FILE_EXTENSION = /\.[^.]*$/g;

/**
 * Matches payment IDs in a payment group radio ID, captured in `commaSeparatedIds`.
 *
 * Examples:
 * - `paymentIds-1,2` → match `1,2` ✓
 * - `paymentIds-abc` → no match ✗
 */
export const PAYMENT_GROUP_RADIO_ID = /paymentIds-(?<commaSeparatedIds>(\d+,?)+)/;

/**
 * Matches an amendment heading data attribute followed by one or more digits.
 *
 * Examples:
 * - `amendment--heading-12` → match ✓
 * - `amendment--heading-x` → no match ✗
 */
export const AMENDMENT_HEADING_DATA_CY = /^amendment--heading-\d+$/;

/**
 * Matches a supply contract submission message followed by any non-line-terminator character.
 *
 * Examples:
 * - `Supply Contract submitted to UKEF.` → match ✓
 * - `Supply Contract submitted to UKEF` → no match ✗
 */
export const SUPPLY_CONTRACT_SUBMITTED = /Supply Contract submitted to UKEF./;

/**
 * Matches a supply contract return message followed by any non-line-terminator character.
 *
 * Examples:
 * - `Supply Contract returned to maker.` → match ✓
 * - `Supply Contract returned to maker` → no match ✗
 */
export const SUPPLY_CONTRACT_RETURNED = /Supply Contract returned to maker./;

/**
 * Matches a supply contract abandonment message followed by any non-line-terminator character.
 *
 * Examples:
 * - `Supply Contract abandoned.` → match ✓
 * - `Supply Contract abandoned` → no match ✗
 */
export const SUPPLY_CONTRACT_ABANDONED = /Supply Contract abandoned./;
