import axios, { AxiosError } from 'axios';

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
 * @returns An object containing selected Axios error fields for logging.
 */
export const axiosErrorSanitiser = <T, D, P>(error: AxiosError<T, D, P>) => {
  const params: unknown = error.config?.params;

  return {
    url: error?.config?.url,
    baseURL: error?.config?.baseURL,
    params,
    method: error?.config?.method,
    requestData: error?.config?.data,
    data: error.response?.data,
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
 * @returns A sanitized version of the error if it is an Axios error, otherwise the original error.
 */
export const sanitiseErrorForLogging = (error: unknown): unknown => (axios.isAxiosError(error) ? axiosErrorSanitiser(error) : error);
