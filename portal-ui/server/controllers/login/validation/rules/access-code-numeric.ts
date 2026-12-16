import Joi from 'joi';
import { REGEX } from '@ukef/dtfs2-common';
import { ValidationErrorsObject } from '@ukef/portal-ui/server/types/view-models/two-factor-authentication/check-your-email-access-code-view-model';

/**
 * Access code numeric validation rule
 * Validates that the access code contains only numeric digits
 * @param formBody - The submitted form data
 * @param errors - Existing validation errors
 * @returns Updated validation errors
 */
export const accessCodeNumericRule = (formBody: { sixDigitAccessCode?: string }, errors: Record<string, unknown>): ValidationErrorsObject => {
  const newErrors = { ...errors } as ValidationErrorsObject;

  const { sixDigitAccessCode } = formBody;

  // Only validate if the field has content (empty validation is handled by accessCodeRule)
  if (sixDigitAccessCode && sixDigitAccessCode.trim() !== '') {
    const { error } = Joi.string().length(6).pattern(REGEX.DATE_YEAR_DIGITS).validate(sixDigitAccessCode.trim());

    if (error) {
      newErrors.sixDigitAccessCode = {
        text: 'Access code must be 6 numbers',
        order: '1',
      };
    }
  }

  return newErrors;
};
