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
 * Retrieves credential-free request context for application-wide middleware logs.
 * Extracts the HTTP method and up to two path segments, omitting root-level password-reset tokens.
 * This helps ensure that sensitive information in query strings or fragments is not logged.
 * @param req The Express request object.
 * @returns HTTP method and up to two path segments, excluding reset tokens, query strings and fragments.
 */
export const getSafeRequestContext = (req: { method?: unknown; originalUrl?: unknown; url?: unknown }): string => {
  // Determine the HTTP method, defaulting to 'UNKNOWN' if not available.
  const method = typeof req.method === 'string' ? req.method.toUpperCase() : 'UNKNOWN';
  // Determine the raw URL from originalUrl or url.
  let rawUrl = '';

  /**
   * if originalUrl is available, use it; otherwise, fall back to url.
   * this ensures that we use the most accurate URL available for logging purposes.
   */
  if (typeof req.originalUrl === 'string') {
    rawUrl = req.originalUrl;
  } else if (typeof req.url === 'string') {
    rawUrl = req.url;
  }

  /**
   * Extract the path portion of the URL, excluding query strings and fragments.
   * This helps prevent logging sensitive query parameters or fragments.
   */
  const path = rawUrl.split(/[?#]/)[0] ?? '';
  const pathSegments = path.split('/').filter(Boolean);
  const segments = pathSegments.slice(0, pathSegments[0]?.toLowerCase() === 'reset-password' ? 1 : 2);
  const coarsePath = segments.length > 0 ? `/${segments.join('/')}` : '[unknown path]';

  return `${method} ${coarsePath}`;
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
 * Validation field paths are preserved and may contain user-controlled data.
 * Multipart and stream objects are omitted. Unstructured text and other non-plain objects may still contain undiscovered secrets.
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
  const redacted: unknown = cloneDeepWith(parsed, (item: unknown, key: unknown, parent: unknown) => {
    if (key === 'path' && typeof item === 'string' && parent !== null && typeof parent === 'object' && 'type' in parent && parent.type === 'field') {
      return item;
    }

    /**
     * if the current key is 'value' and the parent object has a sensitive path, redact it.
     * eg { path: 'signInToken', value: 'credential' } would be redacted because 'signInToken' is sensitive.
     */
    if (
      key === 'value' &&
      parent !== null &&
      typeof parent === 'object' &&
      'path' in parent &&
      typeof parent.path === 'string' &&
      containsSensitiveName(parent.path)
    ) {
      return '[REDACTED]';
    }

    // Redact if the key or the value contains sensitive information.
    if ((typeof key === 'string' && containsSensitiveName(key)) || (typeof item === 'string' && containsSensitiveName(item))) {
      return '[REDACTED]';
    }

    /**
     * avoid redacting ArrayBuffer views and ArrayBuffers themselves.
     * this addresses performance concerns by avoiding unnecessary deep cloning of large binary data.
     */
    if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer) {
      return item;
    }

    if ((item !== null && typeof item === 'object' && 'pipe' in item && typeof item.pipe === 'function') || item instanceof FormData) {
      return '[REDACTED]';
    }

    // Redact non-plain objects whose own keys are sensitive; otherwise return them unchanged without recursing.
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
