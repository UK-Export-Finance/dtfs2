import { PassThrough } from 'stream';
import { AxiosError, AxiosHeaders } from 'axios';
import httpMocks, { RequestOptions } from 'node-mocks-http';
import api from '../../../api';
import { getReportDownload, GetReportDownloadRequest } from '.';
import { MOCK_TFM_SESSION_USER } from '../../../test-mocks/mock-tfm-session-user';

jest.mock('../../../api');

const createHttpMocks = (options: RequestOptions) => httpMocks.createMocks<GetReportDownloadRequest>(options);

describe('controllers/utilisation-reports/report-download', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('getReportDownload', () => {
    const getHttpMocks = () =>
      createHttpMocks({
        session: { userToken: 'user-token', user: MOCK_TFM_SESSION_USER },
        params: { id: '6581' },
      });

    it("renders the 'problem-with-service' page on error", async () => {
      // Arrange
      const { res, req } = getHttpMocks();

      jest.mocked(api.downloadUtilisationReport).mockRejectedValue({
        response: { status: 404 },
      });

      // Act
      await getReportDownload(req, res);

      // Assert
      expect(res._getRenderView()).toEqual('_partials/problem-with-service.njk');
    });

    it('should omit streamed response data and headers when logging an Axios error', async () => {
      // Arrange
      const { res, req } = getHttpMocks();
      const logSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const config = { url: '/reports/6581', responseType: 'stream' as const, headers: new AxiosHeaders({ Authorization: 'session-secret' }) };
      const response = { status: 500, statusText: 'Server error', headers: {}, config, data: new PassThrough() };
      const error = new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, undefined, response);
      jest.mocked(api.downloadUtilisationReport).mockRejectedValue(error);

      // Act
      await getReportDownload(req, res);

      // Assert
      expect(logSpy).toHaveBeenCalledWith('Failed to download utilisation report', expect.objectContaining({ data: '[stream omitted]', responseStatus: 500 }));
      expect(JSON.stringify(logSpy.mock.calls)).not.toContain('session-secret');
      expect(res._getRenderView()).toEqual('_partials/problem-with-service.njk');
      logSpy.mockRestore();
    });

    it('returns the expected headers and file content', async () => {
      // Arrange
      const { req, res } = getHttpMocks();

      const mockData = new PassThrough();
      const dataPipeSpy = jest.spyOn(mockData, 'pipe');

      const mockHeaders = {
        'content-disposition': 'mock-content-disposition',
        'content-type': 'mock-content-type',
      };

      jest.mocked(api.downloadUtilisationReport).mockResolvedValue({
        data: mockData,
        headers: mockHeaders,
      });

      // Act
      await getReportDownload(req, res);

      // Assert
      expect(api.downloadUtilisationReport).toHaveBeenCalledWith(req.session.userToken, req.params.id);

      expect(res._getHeaders()).toEqual(mockHeaders);
      expect(dataPipeSpy).toHaveBeenCalledTimes(1);
    });
  });
});
