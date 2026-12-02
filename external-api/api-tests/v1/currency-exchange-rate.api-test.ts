import { HttpStatusCode } from 'axios';
import { CURRENCY } from '@ukef/dtfs2-common';
import { axiosMock } from '@ukef/dtfs2-common/test-helpers/axios-mock-adapter';
import { app } from '@ukef/external-api/server/createApp';
import { api } from '@ukef/external-api/api-tests/api';

const { APIM_MDM_URL } = process.env;
const { get } = api(app);

const mockResponses = {
  GBP: {
    status: HttpStatusCode.Ok,
    data: [
      {
        id: 'GBP#GBP#20261201',
        sourceCurrencyId: 'GBP',
        targetCurrencyId: 'GBP',
        currencyPair: 'GBP-GBP X-RATE',
        bidPrice: 1,
        askPrice: 1,
        lastPrice: 1,
        midPrice: 1,
        createdAt: '2026-12-01T17:33:54',
        lastUpdated: '2026-12-01T17:34:20.777',
        effectiveFrom: '2026-12-01T00:00:00',
        effectiveTo: '9999-12-31T00:00:00',
      },
    ],
  },
  USD: {
    status: HttpStatusCode.Ok,
    data: [
      {
        id: 'GBP#USD#20261201',
        sourceCurrencyId: 'GBP',
        targetCurrencyId: 'USD',
        currencyPair: 'GBP-USD X-RATE',
        bidPrice: 1.2516,
        askPrice: 1.2518,
        lastPrice: 1.2517,
        midPrice: 1.2517,
        createdAt: '2026-12-01T17:33:54',
        lastUpdated: '2026-12-01T17:34:20.777',
        effectiveFrom: '2026-12-01T00:00:00',
        effectiveTo: '9999-12-31T00:00:00',
      },
    ],
  },
  EUR: {
    status: HttpStatusCode.Ok,
    data: [
      {
        id: 'GBP#EUR#20261201',
        sourceCurrencyId: 'GBP',
        targetCurrencyId: 'EUR',
        currencyPair: 'GBP-EUR X-RATE',
        bidPrice: 1.1466,
        askPrice: 1.1468,
        lastPrice: 1.1467,
        midPrice: 1.1467,
        createdAt: '2026-12-01T17:33:54',
        lastUpdated: '2026-12-01T17:34:20.777',
        effectiveFrom: '2026-12-01T00:00:00',
        effectiveTo: '9999-12-31T00:00:00',
      },
    ],
  },
  JPY: {
    status: HttpStatusCode.Ok,
    data: [
      {
        id: 'GBP#JPY#20261201',
        sourceCurrencyId: 'GBP',
        targetCurrencyId: 'JPY',
        currencyPair: 'GBP-JPY X-RATE',
        bidPrice: 168.2,
        askPrice: 168.224,
        lastPrice: 168.212,
        midPrice: 168.212,
        createdAt: '2026-12-01T17:33:54',
        lastUpdated: '2026-12-01T17:34:20.777',
        effectiveFrom: '2026-12-01T00:00:00',
        effectiveTo: '9999-12-31T00:00:00',
      },
    ],
  },
  CAD: {
    status: HttpStatusCode.Ok,
    data: [
      {
        id: 'GBP#CAD#20261201',
        sourceCurrencyId: 'GBP',
        targetCurrencyId: 'CAD',
        currencyPair: 'GBP-CAD X-RATE',
        bidPrice: 1.6874,
        askPrice: 1.6877,
        lastPrice: 1.6876,
        midPrice: 1.68755,
        createdAt: '2026-12-01T17:33:54',
        lastUpdated: '2026-12-01T17:34:20.777',
        effectiveFrom: '2026-12-01T00:00:00',
        effectiveTo: '9999-12-31T00:00:00',
      },
    ],
  },
  RON: {
    status: HttpStatusCode.Ok,
    data: [
      {
        id: 'GBP#RON#20261201',
        sourceCurrencyId: 'GBP',
        targetCurrencyId: 'RON',
        currencyPair: 'GBP-RON X-RATE',
        bidPrice: 5.6453,
        askPrice: 5.6561,
        lastPrice: 5.6507,
        midPrice: 5.6507,
        createdAt: '2026-12-01T17:33:54',
        lastUpdated: '2026-12-01T17:34:20.777',
        effectiveFrom: '2026-12-01T00:00:00',
        effectiveTo: '9999-12-31T00:00:00',
      },
    ],
  },
};

// Mock endpoints with respective responses
const currencyMockCases = [
  {
    endpoint: 'source=GBP&target=GBP',
    mockResponse: mockResponses.GBP.data,
  },
  {
    endpoint: 'source=GBP&target=USD',
    mockResponse: mockResponses.USD.data,
  },
  {
    endpoint: 'source=GBP&target=EUR',
    mockResponse: mockResponses.EUR.data,
  },
  {
    endpoint: 'source=GBP&target=JPY',
    mockResponse: mockResponses.JPY.data,
  },
  {
    endpoint: 'source=GBP&target=CAD',
    mockResponse: mockResponses.CAD.data,
  },
  {
    endpoint: 'source=GBP&target=RON',
    mockResponse: mockResponses.RON.data,
  },
  {
    endpoint: 'source=JPY&target=GBP',
    mockResponse: mockResponses.JPY.data,
  },
  {
    endpoint: 'source=USD&target=GBP',
    mockResponse: mockResponses.USD.data,
  },
  {
    endpoint: 'source=RON&target=GBP',
    mockResponse: mockResponses.RON.data,
  },
];

// Axios mock possible currencies responses
currencyMockCases.forEach(({ endpoint, mockResponse }) => {
  const url = `${APIM_MDM_URL}v1/currencies/exchange?${endpoint}`;
  axiosMock.onGet(url).reply(HttpStatusCode.Ok, mockResponse);
});

describe('/currency-exchange-rate', () => {
  describe('GET /v1/currency-exchange-rate/:source/:target', () => {
    describe('GBP -> X', () => {
      it('GBP -> GBP', async () => {
        const { status, body } = await get(`/currency-exchange-rate/GBP/GBP`);
        expect(status).toEqual(HttpStatusCode.Ok);
        expect(body.exchangeRate).toEqual(mockResponses.GBP.data[0].midPrice);
      });

      it('GBP -> USD', async () => {
        const { status, body } = await get(`/currency-exchange-rate/GBP/USD`);
        expect(status).toEqual(HttpStatusCode.Ok);
        expect(body.exchangeRate).toEqual(mockResponses.USD.data[0].midPrice);
      });

      it('GBP -> EUR', async () => {
        const { status, body } = await get(`/currency-exchange-rate/GBP/EUR`);
        expect(status).toEqual(HttpStatusCode.Ok);
        expect(body.exchangeRate).toEqual(mockResponses.EUR.data[0].midPrice);
      });

      it('GBP -> JPY', async () => {
        const { status, body } = await get(`/currency-exchange-rate/GBP/JPY`);
        expect(status).toEqual(HttpStatusCode.Ok);
        expect(body.exchangeRate).toEqual(mockResponses.JPY.data[0].midPrice);
      });

      it('GBP -> CAD', async () => {
        const { status, body } = await get(`/currency-exchange-rate/GBP/CAD`);
        expect(status).toEqual(HttpStatusCode.Ok);
        expect(body.exchangeRate).toEqual(mockResponses.CAD.data[0].midPrice);
      });

      it('GBP -> RON', async () => {
        const { status, body } = await get(`/currency-exchange-rate/GBP/RON`);
        expect(status).toEqual(HttpStatusCode.Ok);
        expect(body.exchangeRate).toEqual(mockResponses.RON.data[0].midPrice);
      });
    });

    describe('X -> GBP', () => {
      it('USD -> GBP', async () => {
        const { status, body } = await get(`/currency-exchange-rate/USD/GBP`);
        expect(status).toEqual(HttpStatusCode.Ok);

        const inverted = Number((1 / mockResponses.USD.data[0].midPrice).toFixed(2));
        expect(body.exchangeRate).toEqual(inverted);
      });

      it('JPY -> GBP', async () => {
        const { status, body } = await get(`/currency-exchange-rate/JPY/GBP`);
        expect(status).toEqual(HttpStatusCode.Ok);

        const inverted = Number((1 / mockResponses.JPY.data[0].midPrice).toFixed(2));
        expect(body.exchangeRate).toEqual(inverted);
      });

      it('EUR -> GBP', async () => {
        const { status, body } = await get(`/currency-exchange-rate/EUR/GBP`);
        expect(status).toEqual(HttpStatusCode.Ok);

        const inverted = Number((1 / mockResponses.EUR.data[0].midPrice).toFixed(2));
        expect(body.exchangeRate).toEqual(inverted);
      });

      it('CAD -> GBP', async () => {
        const { status, body } = await get(`/currency-exchange-rate/CAD/GBP`);
        expect(status).toEqual(HttpStatusCode.Ok);

        const inverted = Number((1 / mockResponses.CAD.data[0].midPrice).toFixed(2));
        expect(body.exchangeRate).toEqual(inverted);
      });

      it('RON -> GBP', async () => {
        const { status, body } = await get(`/currency-exchange-rate/RON/GBP`);
        expect(status).toEqual(HttpStatusCode.Ok);

        const inverted = Number((1 / mockResponses.RON.data[0].midPrice).toFixed(2));
        expect(body.exchangeRate).toEqual(inverted);
      });
    });

    const invalidCurrencyTestCases = [
      ['abc', CURRENCY.GBP],
      ['EUR', '123'],
      ['localhost', CURRENCY.GBP],
      ['EUR', '127.0.0.1'],
      ['{}', CURRENCY.GBP],
      ['EUR', '{}'],
      ['[]', CURRENCY.GBP],
      ['EUR', '[]'],
    ];

    describe('Invalid inputs', () => {
      test.each(invalidCurrencyTestCases)('should return a 400 if you provide invalid currencies %s, %s', async (currencySource, currencyTarget) => {
        const { status, body } = await get(`/currency-exchange-rate/${currencySource}/${currencyTarget}`);

        expect(status).toEqual(HttpStatusCode.BadRequest);
        expect(body).toMatchObject({ data: 'Invalid currency provided', status: HttpStatusCode.BadRequest });
      });
    });
  });
});
