import axios, { AxiosError } from 'axios';
import { cloneDeepWith, isPlainObject } from 'lodash';
import { SENSITIVE_LOGGING_KEYS } from '../../constants';

/**
 * Retrieves the safe route path from an Express request object.
 * @param req The Express request object.
 * @returns The safe route path if available, otherwise '[route unavailable]'.
 */
export const getSafeRoute = (req: { route: unknown }): string => {
  const { route } = req;
  return route !== null && typeof route === 'object' && 'path' in route && typeof route.path === 'string' ? route.path : '[route unavailable]';
};

/**
 * Checks if a string contains any sensitive names defined in SENSITIVE_LOGGING_KEYS.
 * @param value The string value to check for sensitive names.
 * @returns True if the value contains any sensitive names, false otherwise.
 */
const containsSensitiveName = (value: string): boolean =>
  SENSITIVE_LOGGING_KEYS.some((sensitiveKey) => value.toLowerCase().includes(sensitiveKey.toLowerCase()));

/**
 * Redacts sensitive names in structured values and obvious unstructured text.
 * Unstructured text and non-plain objects may still contain undiscovered secrets.
 * @param value The value containing potentially sensitive fields.
 * @returns A redacted logging projection.
 */
export const redactSensitiveValues = (value: unknown): unknown => {
  let parsed = value;

  // Attempt to parse string values as JSON to handle structured data.
  if (typeof value === 'string') {
    try {
      const json: unknown = JSON.parse(value);
      parsed = json;
    } catch {
      return containsSensitiveName(value) ? '[REDACTED]' : value;
    }

    // If parsing succeeded but the result is not an object, treat it as unstructured text.
    if (parsed === null || typeof parsed !== 'object') {
      return containsSensitiveName(value) ? '[REDACTED]' : value;
    }
  }

  // Recursively redact sensitive values in objects and arrays.
  const redacted: unknown = cloneDeepWith(parsed, (item: unknown, key: unknown) => {
    // Redact if the key or the value contains sensitive information.
    if ((typeof key === 'string' && containsSensitiveName(key)) || (typeof item === 'string' && containsSensitiveName(item))) {
      return '[REDACTED]';
    }

    // Redact non-plain objects (e.g. headers, buffers, streams) whose own keys are sensitive; otherwise return them unchanged without recursing.
    if (item !== null && typeof item === 'object' && !Array.isArray(item) && !isPlainObject(item)) {
      return Object.keys(item).some(containsSensitiveName) ? '[REDACTED]' : item;
    }

    return undefined;
  });

  // Return the redacted value, stringifying it if the original input was a string.
  return typeof value === 'string' ? JSON.stringify(redacted) : redacted;
};

/**
 * Sanitises an Axios error for logging purposes.
 * Extracts relevant fields from an Axios error while omitting headers and connection details.
 * URLs are not redacted. Sensitive keys in structured parameters and payloads are redacted.
 * logs the:
 * - request URL and base URL
 * - query parameters
 * - HTTP method
 * - request payload
 * - response data
 * - HTTP status codes
 * - error code
 * @param error The Axios error to sanitise.
 * @param route Optional route string to override the URL and baseURL in the sanitised output.
 * @returns An object containing selected Axios error fields for logging.
 */
export const axiosErrorSanitiser = <T, D, P>(error: AxiosError<T, D, P>, route?: string) => {
  const params: unknown = error.config?.params;

  return {
    url: route ?? error?.config?.url,
    baseURL: route ?? error?.config?.baseURL,
    params: redactSensitiveValues(params),
    method: error?.config?.method,
    requestData: redactSensitiveValues(error?.config?.data),
    data: error.config?.responseType === 'stream' ? '[stream omitted]' : redactSensitiveValues(error.response?.data),
    status: error?.status,
    responseStatus: error.response?.status,
    code: error?.code,
  };
};

/**
 * Returns a logging projection for Axios errors without changing the original error.
 * if error is an Axios error, it returns a sanitised version of the error suitable for logging.
 * Otherwise, it returns the original error.
 * @param error The error to sanitise for logging.
 * @returns A sanitised version of the error if it is an Axios error, otherwise the original error.
 */
export const sanitiseErrorForLogging = (error: unknown, route?: string): unknown => (axios.isAxiosError(error) ? axiosErrorSanitiser(error, route) : error);
