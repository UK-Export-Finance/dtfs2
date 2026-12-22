import axios, { AxiosError } from 'axios';
import { SENSITIVE_LOGGING_KEYS } from '../../constants';

/**
 * Redacts sensitive values from an object based on predefined sensitive keys.
 * eg { password: 'my-password' } becomes { password: '[REDACTED]' }
 * used for tokens, passwords, otp or api-keys etc
 * @param obj The object containing potentially sensitive values.
 * @returns A new object with sensitive values redacted.
 */
export const redactSensitiveValues = (obj: Record<string, unknown>): Record<string, unknown> => {
  const redactedObj: Record<string, unknown> = { ...obj };

  for (const key of Object.keys(redactedObj)) {
    const lowerCaseKey = key.toLowerCase();

    if (SENSITIVE_LOGGING_KEYS.some((sensitiveKey) => lowerCaseKey.includes(sensitiveKey.toLowerCase()))) {
      redactedObj[key] = '[REDACTED]';
    }
  }

  return redactedObj;
};

/**
 * Sanitises an Axios error for logging purposes.
 * Extracts relevant fields from an Axios error while omitting headers and connection details.
 * URLs, query parameters, request payloads and response data are not redacted.
 * logs the:
 * - request URL and base URL
 * - query parameters
 * - HTTP method
 * - request payload
 * - response data
 * - HTTP status codes
 * - error code
 * @param error The Axios error to sanitise.
 * @returns An object containing selected Axios error fields for  logging.
 */
export const axiosErrorSanitiser = <T, D, P>(error: AxiosError<T, D, P>) => {
  const params: unknown = error.config?.params;

  return {
    url: error?.config?.url,
    baseURL: error?.config?.baseURL,
    params: redactSensitiveValues(params as Record<string, unknown>),
    method: error?.config?.method,
    requestData: redactSensitiveValues(error?.config?.data as Record<string, unknown>),
    data: error.config?.responseType === 'stream' ? '[stream omitted]' : redactSensitiveValues(error.response?.data as Record<string, unknown>),
    status: error?.status,
    responseStatus: error.response?.status,
    code: error?.code,
  };
};

/**
 * Returns a logging projection for Axios errors without changing the original error.
 * if error is an Axios error, it returns a sanitized version of the error suitable for logging.
 * Otherwise, it returns the original error.
 * @param error The error to sanitise for logging.
 * @returns A sanitized version of the error if it is an Axios error, otherwise the origin al error.
 */
export const sanitiseErrorForLogging = (error: unknown): unknown => (axios.isAxiosError(error) ? axiosErrorSanitiser(error) : error);
