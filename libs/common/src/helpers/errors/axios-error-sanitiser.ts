import { AxiosError } from 'axios';

/**
 * Sanitises an Axios error for logging purposes.
 * Extracts relevant fields from an Axios error while omitting sensitive information
 * eg omitting headers that may contain sensitive information like the api-key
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
