import { add, format } from 'date-fns';

import requestDateValidation from './amendmentRequestDate.validate';

describe('requestDateValidation()', () => {
  it('should return an error if no request amendment date is provided', async () => {
    // Arrange
    const body = {
      'amendment-request-date-day': '',
      'amendment-request-date-month': '',
      'amendment-request-date-year': '',
    };

    const mockFacility = {
      _id: '12345',
      facilitySnapshot: {
        _id: '12345',
        dealId: '4567',
        dates: {
          inclusionNoticeReceived: 1650538933299,
        },
      },
      amendments: [],
    };

    // Act
    const result = await requestDateValidation.amendmentRequestDateValidation(body, mockFacility);

    // Assert
    const expected = {
      amendmentRequestDate: null,
      errorsObject: {
        errors: {
          errorSummary: [
            {
              href: '#amendmentRequestDate',
              text: 'Enter the date the bank requested the amendment',
            },
          ],
          fieldErrors: {
            amendmentRequestDate: {
              text: 'Enter the date the bank requested the amendment',
            },
          },
        },
        amendmentRequestDateDay: '',
        amendmentRequestDateMonth: '',
        amendmentRequestDateYear: '',
      },
      amendmentRequestDateErrors: [
        {
          errRef: 'amendmentRequestDate',
          errMsg: 'Enter the date the bank requested the amendment',
        },
      ],
    };

    expect(result).toEqual(expected);
  });

  it('should return an error if the amendment date is before the submission date', async () => {
    // Arrange
    const body = {
      'amendment-request-date-day': '5',
      'amendment-request-date-month': '04',
      'amendment-request-date-year': '2022',
    };

    const mockFacility = {
      _id: '12345',
      facilitySnapshot: {
        _id: '12345',
        dealId: '4567',
        dates: {
          inclusionNoticeReceived: 1650538933299,
        },
      },
      amendments: [],
    };

    // Act
    const result = await requestDateValidation.amendmentRequestDateValidation(body, mockFacility);

    // Assert
    const expected = {
      amendmentRequestDate: result.amendmentRequestDate,
      errorsObject: {
        errors: {
          errorSummary: [
            {
              href: '#amendmentRequestDate',
              text: 'Amendment request date cannot be before the notice submission date',
            },
          ],
          fieldErrors: {
            amendmentRequestDate: {
              text: 'Amendment request date cannot be before the notice submission date',
            },
          },
        },
        amendmentRequestDateDay: '5',
        amendmentRequestDateMonth: '04',
        amendmentRequestDateYear: '2022',
      },
      amendmentRequestDateErrors: [
        {
          errRef: 'amendmentRequestDate',
          errMsg: 'Amendment request date cannot be before the notice submission date',
        },
      ],
    };

    expect(result).toEqual(expected);
  });

  it('should return an error if the amendment date is in the future', async () => {
    // Arrange
    const today = new Date();
    const future = add(today, { days: 7 });

    const futureDay = format(future, 'dd');
    const futureMonth = format(future, 'MM');
    const futureYear = format(future, 'yyyy');

    const body = {
      'amendment-request-date-day': futureDay.toString(),
      'amendment-request-date-month': futureMonth.toString(),
      'amendment-request-date-year': futureYear.toString(),
    };

    const mockFacility = {
      _id: '12345',
      facilitySnapshot: {
        _id: '12345',
        dealId: '4567',
        dates: {
          inclusionNoticeReceived: 1650538933299,
        },
      },
      amendments: [],
    };

    // Act
    const result = await requestDateValidation.amendmentRequestDateValidation(body, mockFacility);

    // Assert
    const expected = {
      amendmentRequestDate: result.amendmentRequestDate,
      errorsObject: {
        errors: {
          errorSummary: [
            {
              href: '#amendmentRequestDate',
              text: 'Amendment request date cannot be in the future',
            },
          ],
          fieldErrors: {
            amendmentRequestDate: {
              text: 'Amendment request date cannot be in the future',
            },
          },
        },
        amendmentRequestDateDay: futureDay.toString(),
        amendmentRequestDateMonth: futureMonth.toString(),
        amendmentRequestDateYear: futureYear.toString(),
      },
      amendmentRequestDateErrors: [
        {
          errRef: 'amendmentRequestDate',
          errMsg: 'Amendment request date cannot be in the future',
        },
      ],
    };

    expect(result).toEqual(expected);
  });

  it('should return an error if the amendment date has 2 numbers for the year', async () => {
    // Arrange
    const today = new Date();
    const future = add(today, { days: 7 });

    const futureDay = format(future, 'dd');
    const futureMonth = format(future, 'MM');

    const body = {
      'amendment-request-date-day': futureDay.toString(),
      'amendment-request-date-month': futureMonth.toString(),
      'amendment-request-date-year': '22',
    };

    const mockFacility = {
      _id: '12345',
      facilitySnapshot: {
        _id: '12345',
        dealId: '4567',
        dates: {
          inclusionNoticeReceived: 1650538933299,
        },
      },
      amendments: [],
    };

    // Act
    const result = await requestDateValidation.amendmentRequestDateValidation(body, mockFacility);

    // Assert
    const expected = {
      amendmentRequestDate: result.amendmentRequestDate,
      errorsObject: {
        errors: {
          errorSummary: [
            {
              href: '#amendmentRequestDate',
              text: 'The year for the amendment request date must include 4 numbers',
            },
          ],
          fieldErrors: {
            amendmentRequestDate: {
              text: 'The year for the amendment request date must include 4 numbers',
            },
          },
        },
        amendmentRequestDateDay: futureDay.toString(),
        amendmentRequestDateMonth: futureMonth.toString(),
        amendmentRequestDateYear: '22',
      },
      amendmentRequestDateErrors: [
        {
          errRef: 'amendmentRequestDate',
          errMsg: 'The year for the amendment request date must include 4 numbers',
        },
      ],
    };

    expect(result).toEqual(expected);
  });

  it('should return an error if the amendment date has a space between the year numbers', async () => {
    // Arrange
    const today = new Date();
    const future = add(today, { days: 7 });

    const futureDay = format(future, 'dd');
    const futureMonth = format(future, 'MM');

    const body = {
      'amendment-request-date-day': futureDay.toString(),
      'amendment-request-date-month': futureMonth.toString(),
      'amendment-request-date-year': '2 22',
    };

    const mockFacility = {
      _id: '12345',
      facilitySnapshot: {
        _id: '12345',
        dealId: '4567',
        dates: {
          inclusionNoticeReceived: 1650538933299,
        },
      },
      amendments: [],
    };

    // Act
    const result = await requestDateValidation.amendmentRequestDateValidation(body, mockFacility);

    // Assert
    const expected = {
      amendmentRequestDate: result.amendmentRequestDate,
      errorsObject: {
        errors: {
          errorSummary: [
            {
              href: '#amendmentRequestDate',
              text: 'The year for the amendment request date must include 4 numbers',
            },
          ],
          fieldErrors: {
            amendmentRequestDate: {
              text: 'The year for the amendment request date must include 4 numbers',
            },
          },
        },
        amendmentRequestDateDay: futureDay.toString(),
        amendmentRequestDateMonth: futureMonth.toString(),
        amendmentRequestDateYear: '2 22',
      },
      amendmentRequestDateErrors: [
        {
          errRef: 'amendmentRequestDate',
          errMsg: 'The year for the amendment request date must include 4 numbers',
        },
      ],
    };

    expect(result).toEqual(expected);
  });

  it('should return no errors if the amendment date is today', async () => {
    // Arrange
    const today = new Date();

    const todayDay = format(today, 'dd');
    const todayMonth = format(today, 'MM');
    const todayYear = format(today, 'yyyy');

    const body = {
      'amendment-request-date-day': todayDay.toString(),
      'amendment-request-date-month': todayMonth.toString(),
      'amendment-request-date-year': todayYear.toString(),
    };

    const mockFacility = {
      _id: '12345',
      facilitySnapshot: {
        _id: '12345',
        dealId: '4567',
        dates: {
          inclusionNoticeReceived: 1650538933299,
        },
      },
      amendments: [],
    };

    // Act
    const result = await requestDateValidation.amendmentRequestDateValidation(body, mockFacility);

    // Assert
    const expected = {
      amendmentRequestDate: result.amendmentRequestDate,
      errorsObject: {
        errors: {
          errorSummary: [],
          fieldErrors: {},
        },
        amendmentRequestDateDay: todayDay.toString(),
        amendmentRequestDateMonth: todayMonth.toString(),
        amendmentRequestDateYear: todayYear.toString(),
      },
      amendmentRequestDateErrors: [],
    };

    expect(result).toEqual(expected);
  });

  describe('date-only comparisons', () => {
    const body = {
      'amendment-request-date-day': '02',
      'amendment-request-date-month': '12',
      'amendment-request-date-year': '2026',
    };

    afterEach(() => {
      jest.useRealTimers();
    });

    it.each(['00:00:00.000', '00:30:00.000', '01:59:59.999', '02:00:00.000', '02:02:02.001', '02:02:02.002', '02:03:00.000', '12:00:00.000', '23:59:59.999'])(
      'should accept today at %s, including the notice submission date',
      (time) => {
        // Arrange
        const [hour, minute, second, millisecond] = time.split(/[:.]/).map(Number);
        jest.useFakeTimers().setSystemTime(new Date(2026, 11, 2, hour, minute, second, millisecond));
        const facility = {
          facilitySnapshot: {
            dates: { inclusionNoticeReceived: new Date(2026, 11, 2, 0, 0).getTime() },
          },
        };

        // Act
        const result = requestDateValidation.amendmentRequestDateValidation(body, facility);

        // Assert
        expect(result.amendmentRequestDateErrors).toEqual([]);
      },
    );

    it('should reject tomorrow even just before midnight', () => {
      // Arrange
      jest.useFakeTimers().setSystemTime(new Date(2026, 11, 1, 23, 59));
      const facility = {
        facilitySnapshot: {
          dates: { inclusionNoticeReceived: new Date(2026, 11, 1, 0, 0).getTime() },
        },
      };

      // Act
      const result = requestDateValidation.amendmentRequestDateValidation(body, facility);

      // Assert
      expect(result.amendmentRequestDateErrors).toEqual([{ errRef: 'amendmentRequestDate', errMsg: 'Amendment request date cannot be in the future' }]);
    });
  });
});
