import { HttpStatusCode } from 'axios';
import { CURRENCY } from '@ukef/dtfs2-common';
import { axiosMock } from '@ukef/dtfs2-common/test-helpers/axios-mock-adapter';
import { app } from '@ukef/external-api/server/createApp';
import { REGEX } from '@ukef/external-api/server/constants/regex.constants';
import { api } from '@ukef/external-api/api-tests/api';

const { get } = api(app);

const { GBP, USD, EUR, JPY } = CURRENCY;

const mockExchangeRate = {
  bidPrice: 1,
  askPrice: 1,
  lastPrice: 1,
  midPrice: 1,
  createdAt: '2026-12-01T17:33:54',
  lastUpdated: '2026-12-01T17:34:20.777',
  effectiveFrom: '2026-12-01T00:00:00',
  effectiveTo: '9999-12-31T00:00:00',
};

const mockResponses = {
  [GBP]: {
    status: HttpStatusCode.Ok,
    data: [
      {
        ...mockExchangeRate,
        id: `${GBP}#${GBP}#20261201`,
        sourceCurrencyId: GBP,
        targetCurrencyId: GBP,
        currencyPair: `${GBP}-${GBP} X-RATE`,
      },
    ],
  },
  [USD]: {
    status: HttpStatusCode.Ok,
    data: [
      {
        ...mockExchangeRate,
        id: `${GBP}#${USD}#20261201`,
        sourceCurrencyId: GBP,
        targetCurrencyId: USD,
        currencyPair: `${GBP}-${USD} X-RATE`,
      },
    ],
  },
  [EUR]: {
    status: HttpStatusCode.Ok,
    data: [
      {
        ...mockExchangeRate,
        id: `${GBP}#${EUR}#20261201`,
        sourceCurrencyId: GBP,
        targetCurrencyId: EUR,
        currencyPair: `${GBP}-${EUR} X-RATE`,
      },
    ],
  },
  [JPY]: {
    status: HttpStatusCode.Ok,
    data: [
      {
        ...mockExchangeRate,
        id: `${GBP}#${JPY}#20261201`,
        sourceCurrencyId: GBP,
        targetCurrencyId: JPY,
        currencyPair: `${GBP}-${JPY} X-RATE`,
      },
    ],
  },
  CAD: {
    status: HttpStatusCode.Ok,
    data: [
      {
        ...mockExchangeRate,
        id: `${GBP}#CAD#20261201`,
        sourceCurrencyId: GBP,
        targetCurrencyId: 'CAD',
        currencyPair: `${GBP}-CAD X-RATE`,
      },
    ],
  },
  RON: {
    status: HttpStatusCode.Ok,
    data: [
      {
        ...mockExchangeRate,
        id: `${GBP}#RON#20261201`,
        sourceCurrencyId: GBP,
        targetCurrencyId: 'RON',
        currencyPair: `${GBP}-RON X-RATE`,
      },
    ],
  },
};

/**
 * Axios mock possible currencies responses
 * Use a broad regex to match all currency exchange rate calls with or without date
 * Pattern: v2/ods/currencies/exchange?source=X&target=Y[&exchangeRateDate=YYYY-MM-DD]
 */
axiosMock.onGet(REGEX.APIM_CURRENCY_EXCHANGE).reply((config) => {
  // Parse the URL to determine which response to return
  const url = config.url || '';

  // Extract source and target from query params
  const sourceMatch = url.match(/[?&]source=(\w+)/i);
  const targetMatch = url.match(/[?&]target=(\w+)/i);

  if (!sourceMatch || !targetMatch) {
    return [404, { error: 'Invalid parameters' }];
  }

  const source = sourceMatch[1].toUpperCase();
  const target = targetMatch[1].toUpperCase();

  // Map to the appropriate mock response
  // If source is not GBP, we need to return the target->GBP rate (inverted)
  if (source === GBP) {
    // GBP -> X, return X data
    if (target === GBP) {
      return [HttpStatusCode.Ok, mockResponses[GBP].data];
    }

    if (target === USD) {
      return [HttpStatusCode.Ok, mockResponses[USD].data];
    }

    if (target === EUR) {
      return [HttpStatusCode.Ok, mockResponses[EUR].data];
    }

    if (target === JPY) {
      return [HttpStatusCode.Ok, mockResponses[JPY].data];
    }

    if (target === 'CAD') {
      return [HttpStatusCode.Ok, mockResponses.CAD.data];
    }

    if (target === 'RON') {
      return [HttpStatusCode.Ok, mockResponses.RON.data];
    }
  } else {
    // X -> GBP, controller inverts to GBP -> X, so return X data
    if (source === USD) {
      return [HttpStatusCode.Ok, mockResponses[USD].data];
    }

    if (source === EUR) {
      return [HttpStatusCode.Ok, mockResponses[EUR].data];
    }

    if (source === JPY) {
      return [HttpStatusCode.Ok, mockResponses[JPY].data];
    }

    if (source === 'CAD') {
      return [HttpStatusCode.Ok, mockResponses.CAD.data];
    }

    if (source === 'RON') {
      return [HttpStatusCode.Ok, mockResponses.RON.data];
    }
  }

  return [404, { error: 'Unknown currency pair' }];
});

describe('/currency-exchange-rate', () => {
  describe('GET /v1/currency-exchange-rate/:source/:target', () => {
    describe(`${GBP} -> X`, () => {
      it(`${GBP} -> ${GBP}`, async () => {
        // Arrange & Act
        const { status, body } = await get(`/currency-exchange-rate/${GBP}/${GBP}`);

        // Assert
        expect(status).toEqual(HttpStatusCode.Ok);
        expect(body.exchangeRate).toEqual(mockResponses[GBP].data[0].midPrice);
      });

      it(`${GBP} -> ${USD}`, async () => {
        // Arrange & Act
        const { status, body } = await get(`/currency-exchange-rate/${GBP}/${USD}`);

        // Assert
        expect(status).toEqual(HttpStatusCode.Ok);
        expect(body.exchangeRate).toEqual(mockResponses[USD].data[0].midPrice);
      });

      it(`${GBP} -> ${EUR}`, async () => {
        // Arrange & Act
        const { status, body } = await get(`/currency-exchange-rate/${GBP}/${EUR}`);

        // Assert
        expect(status).toEqual(HttpStatusCode.Ok);
        expect(body.exchangeRate).toEqual(mockResponses[EUR].data[0].midPrice);
      });

      it(`${GBP} -> ${JPY}`, async () => {
        // Arrange & Act
        const { status, body } = await get(`/currency-exchange-rate/${GBP}/${JPY}`);

        // Assert
        expect(status).toEqual(HttpStatusCode.Ok);
        expect(body.exchangeRate).toEqual(mockResponses[JPY].data[0].midPrice);
      });

      it(`${GBP} -> CAD`, async () => {
        // Arrange & Act
        const { status, body } = await get(`/currency-exchange-rate/${GBP}/CAD`);

        // Assert
        expect(status).toEqual(HttpStatusCode.Ok);
        expect(body.exchangeRate).toEqual(mockResponses.CAD.data[0].midPrice);
      });

      it(`${GBP} -> RON`, async () => {
        // Arrange & Act
        const { status, body } = await get(`/currency-exchange-rate/${GBP}/RON`);

        // Assert
        expect(status).toEqual(HttpStatusCode.Ok);
        expect(body.exchangeRate).toEqual(mockResponses.RON.data[0].midPrice);
      });
    });

    describe(`X -> ${GBP}`, () => {
      it(`${USD} -> ${GBP}`, async () => {
        // Arrange & Act
        const { status, body } = await get(`/currency-exchange-rate/${USD}/${GBP}`);

        // Assert
        expect(status).toEqual(HttpStatusCode.Ok);

        const inverted = Number((1 / mockResponses[USD].data[0].midPrice).toFixed(2));
        expect(body.exchangeRate).toEqual(inverted);
      });

      it(`${JPY} -> ${GBP}`, async () => {
        // Arrange & Act
        const { status, body } = await get(`/currency-exchange-rate/${JPY}/${GBP}`);

        // Assert
        expect(status).toEqual(HttpStatusCode.Ok);

        const inverted = Number((1 / mockResponses[JPY].data[0].midPrice).toFixed(2));
        expect(body.exchangeRate).toEqual(inverted);
      });

      it(`${EUR} -> ${GBP}`, async () => {
        // Arrange & Act
        const { status, body } = await get(`/currency-exchange-rate/${EUR}/${GBP}`);

        // Assert
        expect(status).toEqual(HttpStatusCode.Ok);

        const inverted = Number((1 / mockResponses[EUR].data[0].midPrice).toFixed(2));
        expect(body.exchangeRate).toEqual(inverted);
      });

      it(`CAD -> ${GBP}`, async () => {
        // Arrange & Act
        const { status, body } = await get(`/currency-exchange-rate/CAD/${GBP}`);

        // Assert
        expect(status).toEqual(HttpStatusCode.Ok);

        const inverted = Number((1 / mockResponses.CAD.data[0].midPrice).toFixed(2));
        expect(body.exchangeRate).toEqual(inverted);
      });

      it(`RON -> ${GBP}`, async () => {
        // Arrange & Act
        const { status, body } = await get(`/currency-exchange-rate/RON/${GBP}`);

        // Assert
        expect(status).toEqual(HttpStatusCode.Ok);

        const inverted = Number((1 / mockResponses.RON.data[0].midPrice).toFixed(2));
        expect(body.exchangeRate).toEqual(inverted);
      });
    });

    // Arrange
    const invalidCurrencyTestCases = [
      ['abc', GBP],
      [EUR, '123'],
      ['localhost', GBP],
      [EUR, '127.0.0.1'],
      ['{}', GBP],
      [EUR, '{}'],
      ['[]', GBP],
      [EUR, '[]'],
    ];

    describe('Invalid inputs', () => {
      test.each(invalidCurrencyTestCases)('should return a 400 if you provide invalid currencies %s, %s', async (currencySource, currencyTarget) => {
        // Act
        const { status, body } = await get(`/currency-exchange-rate/${currencySource}/${currencyTarget}`);

        // Assert
        expect(status).toEqual(HttpStatusCode.BadRequest);
        expect(body).toMatchObject({ data: 'Invalid currency provided', status: HttpStatusCode.BadRequest });
      });
    });
  });
});
