import { REGEX } from '.';

describe('payment checkbox patterns', () => {
  it('captures complete fee record statuses', () => {
    expect(REGEX.FEE_RECORD_STATUS_WITHIN_CHECKBOX_ID.exec('status-TO_DO_AMENDED')?.groups?.status).toBe('TO_DO_AMENDED');
    expect(REGEX.FEE_RECORD_STATUS_WITHIN_CHECKBOX_ID.test('status-TO_DO_EXTRA')).toBe(false);
  });

  it('captures fee record IDs, currency and status in premium payment checkboxes', () => {
    const pattern = REGEX.PREMIUM_PAYMENTS_TABLE_CHECKBOX_ID('(?<currency>GBP|USD)');

    expect(pattern.exec('feeRecordIds-1,2-reportedPaymentsCurrency-GBP-status-TO_DO')?.groups).toEqual({
      commaSeparatedIds: '1,2',
      currency: 'GBP',
      status: 'TO_DO',
    });
    expect(pattern.test('feeRecordIds-1-reportedPaymentsCurrency-GBP-status-UNKNOWN')).toBe(false);
  });

  it('captures keying sheet IDs and statuses', () => {
    expect(REGEX.KEYING_SHEET_ROW_CHECKBOX_ID.exec('feeRecordId-12-status-DONE')?.groups).toEqual({ id: '12', status: 'DONE' });
    expect(REGEX.KEYING_SHEET_ROW_CHECKBOX_ID.test('feeRecordId-12-status-UNKNOWN')).toBe(false);
  });
});
