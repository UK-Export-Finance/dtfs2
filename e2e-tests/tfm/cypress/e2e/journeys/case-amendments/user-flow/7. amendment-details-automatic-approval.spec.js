import { MOCK_DEAL_AIN, fourDaysAgo, oneMonth, today, twoMonths, yearWithZeroLetter } from '@ukef/dtfs2-common/test-helpers';
import { differenceInCalendarMonths, startOfMonth } from 'date-fns';
import relative from '../../../relativeURL';
import { errorSummary } from '../../../partials';
import facilityPage from '../../../pages/facilityPage';
import amendmentsPage from '../../../pages/amendments/amendmentsPage';
import caseDealPage from '../../../pages/caseDealPage';
import { PIM_USER_1, UNDERWRITER_MANAGER_DECISIONS, BANK1_MAKER1, ADMIN, CURRENCY } from '../../../../../../e2e-fixtures';
import { calculateTestFacilityTenorValue } from '../../../../support/utils/facility-tenor';

context('Amendments - automatic approval journey', () => {
  const facilityTenor = calculateTestFacilityTenorValue();

  /**
   * gets the amended tenor for a given facility
   * @param {string} facilityId
   * @returns {string} The amended tenor in months, formatted as "X month(s)".
   */
  const getAmendedTenor = (facilityId) => {
    const url = `${Cypress.config('centralApiProtocol')}${Cypress.config('centralApiHost')}:${Cypress.config('centralApiPort')}`;

    return cy
      .request({
        url: `${url}/v1/tfm/facilities/${facilityId}/amendments`,
        headers: { 'x-api-key': Cypress.config('apiKey') },
      })
      .then(({ body }) => {
        expect(body).to.have.length(1);
        const tenor = body[0]?.tfm?.amendmentExposurePeriodInMonths;
        expect(tenor).to.be.a('number').and.be.greaterThan(0);

        return `${tenor} ${tenor === 1 ? 'month' : 'months'}`;
      });
  };

  describe('Amendment details - Change the Cover end date AND Facility value', () => {
    const coverStartDate = startOfMonth(Number(MOCK_DEAL_AIN.mockFacilities[0].requestedCoverStartDate));
    const originalFacilityTenor = `${differenceInCalendarMonths(oneMonth.date, coverStartDate) + 1} months`;
    const amendedFacilityTenor = `${differenceInCalendarMonths(twoMonths.date, coverStartDate) + 1} months`;
    let dealId;
    let ukefFacilityId;
    const dealFacilities = [];

    before(() => {
      return cy.insertOneDeal(MOCK_DEAL_AIN, BANK1_MAKER1).then((insertedDeal) => {
        dealId = insertedDeal?._id || insertedDeal?.deal?._id;

        const { dealType, mockFacilities } = MOCK_DEAL_AIN;
        const coverStartTimestamp = coverStartDate.getTime().toString();
        const facility = { ...mockFacilities[0], issuedDate: coverStartTimestamp, requestedCoverStartDate: coverStartTimestamp };

        return cy.createFacilities(dealId, [facility], BANK1_MAKER1).then((createdFacilities) => {
          dealFacilities.push(...createdFacilities);
          ukefFacilityId = createdFacilities[0]?.ukefFacilityId;

          return cy.submitDeal(dealId, dealType, PIM_USER_1);
        });
      });
    });

    after(() => {
      cy.deleteDeals(dealId, ADMIN);
      dealFacilities.forEach((facility) => {
        cy.deleteFacility(facility._id, BANK1_MAKER1);
      });
    });

    it('should display facility details and values on deal and facility page', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;

      cy.visit(relative(`/case/${dealId}/deal`));
      caseDealPage.dealFacilitiesTable.row(facilityId).facilityTenor().contains(originalFacilityTenor);
      caseDealPage.dealFacilitiesTable.row(facilityId).facilityCoverEndDate().contains(oneMonth.d_MMMM_yyyy);
      caseDealPage.dealFacilitiesTable.row(facilityId).exportCurrency().contains(`${CURRENCY.GBP} 12,345.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).valueGBP().contains(`${CURRENCY.GBP} 12,345.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).exposure().contains(`${CURRENCY.GBP} 2,469.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).totalValue().contains(`${CURRENCY.GBP} 12,345.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).totalExposure().contains(`${CURRENCY.GBP} 2,469.00`);

      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityValueExportCurrency().contains(`${CURRENCY.GBP} 12,345.00`);
      facilityPage.facilityValueGbp().contains(`${CURRENCY.GBP} 12,345.00`);
      facilityPage.facilityMaximumUkefExposure().contains(`${CURRENCY.GBP} 2,469.00`);

      facilityPage.facilityCoverEndDate().contains(oneMonth.d_MMMM_yyyy);
      facilityPage.facilityTenor().contains(originalFacilityTenor);
    });

    it('should take you to `Check your answers page` page', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;
      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityTabAmendments().click();
      amendmentsPage.addAmendmentButton().should('exist');
      amendmentsPage.addAmendmentButton().contains('Add an amendment request');
      amendmentsPage.addAmendmentButton().click();
      cy.url().should('contain', 'request-date');

      cy.completeDateFormFields({ idPrefix: 'amendment--request-date', year: '22' });

      cy.clickContinueButton();

      errorSummary().contains('The year for the amendment request date must include 4 numbers');
      amendmentsPage.errorMessage().contains('The year for the amendment request date must include 4 numbers');

      cy.completeDateFormFields({ idPrefix: 'amendment--request-date', year: yearWithZeroLetter });

      cy.clickContinueButton();

      errorSummary().contains('The year for the amendment request date must include 4 numbers');
      amendmentsPage.errorMessage().contains('The year for the amendment request date must include 4 numbers');

      cy.completeDateFormFields({ idPrefix: 'amendment--request-date', year: '20 22' });

      cy.clickContinueButton();

      errorSummary().contains('The year for the amendment request date must include 4 numbers');
      amendmentsPage.errorMessage().contains('The year for the amendment request date must include 4 numbers');

      cy.completeDateFormFields({ idPrefix: 'amendment--request-date', year: '2 22' });

      cy.clickContinueButton();

      errorSummary().contains('The year for the amendment request date must include 4 numbers');
      amendmentsPage.errorMessage().contains('The year for the amendment request date must include 4 numbers');

      cy.completeDateFormFields({ idPrefix: 'amendment--request-date' });

      cy.clickContinueButton();

      cy.url().should('contain', 'request-approval');
      // automatic approval
      amendmentsPage.amendmentRequestApprovalNo().click();
      cy.clickContinueButton();
      cy.url().should('contain', 'amendment-effective-date');

      cy.completeDateFormFields({ idPrefix: 'amendment--effective-date', year: '22' });

      cy.clickContinueButton();

      errorSummary().contains('The year for the effective date must include 4 numbers');
      amendmentsPage.errorMessage().contains('The year for the effective date must include 4 numbers');

      cy.completeDateFormFields({ idPrefix: 'amendment--effective-date', year: yearWithZeroLetter });

      cy.clickContinueButton();

      errorSummary().contains('The year for the effective date must include 4 numbers');
      amendmentsPage.errorMessage().contains('The year for the effective date must include 4 numbers');

      cy.completeDateFormFields({ idPrefix: 'amendment--effective-date', date: fourDaysAgo.date });

      cy.clickContinueButton();

      cy.url().should('contain', 'amendment-options');
      amendmentsPage.amendmentCoverEndDateCheckbox().should('not.be.checked');
      amendmentsPage.amendmentFacilityValueCheckbox().should('not.be.checked');

      // update both the cover end date and the facility value
      amendmentsPage.amendmentCoverEndDateCheckbox().click();
      amendmentsPage.amendmentFacilityValueCheckbox().click();
      amendmentsPage.amendmentCoverEndDateCheckbox().should('be.checked');
      amendmentsPage.amendmentFacilityValueCheckbox().should('be.checked');
      cy.clickContinueButton();

      cy.url().should('contain', 'cover-end-date');

      cy.completeDateFormFields({ idPrefix: 'amendment--cover-end-date', date: twoMonths.date });

      cy.clickContinueButton();
      cy.url().should('contain', 'facility-value');
      amendmentsPage.amendmentCurrentFacilityValue().should('contain', '12,345.00');
      cy.keyboardInput(amendmentsPage.amendmentFacilityValueInput(), '123');

      cy.clickContinueButton();
      cy.url().should('contain', 'check-answers');
    });

    it('should validate the content on `Check your answers` page', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;
      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityTabAmendments().click();
      cy.clickContinueButton();
      cy.url().should('contain', 'request-date');
      cy.clickContinueButton();
      cy.url().should('contain', 'request-approval');
      cy.clickContinueButton();
      cy.url().should('contain', 'amendment-effective-date');
      cy.clickContinueButton();
      cy.url().should('contain', 'amendment-options');
      amendmentsPage.amendmentCoverEndDateCheckbox().should('be.checked');
      amendmentsPage.amendmentFacilityValueCheckbox().should('be.checked');
      cy.clickContinueButton();
      cy.url().should('contain', 'cover-end-date');
      cy.clickContinueButton();
      cy.url().should('contain', 'facility-value');
      cy.clickContinueButton();
      cy.url().should('contain', 'check-answers');

      amendmentsPage.amendmentAnswerBankRequestDate().should('contain', today.dayLong);
      amendmentsPage.amendmentAnswerRequireApproval().should('contain', 'No');
      amendmentsPage.amendmentAnswerEffectiveDate().should('contain', fourDaysAgo.dayLong);
      amendmentsPage.amendmentAnswerCoverEndDate().should('contain', twoMonths.dd_MMM_yyyy);
      amendmentsPage.amendmentAnswerFacilityValue().should('contain', 'GBP 123.00');

      cy.clickContinueButton();
      amendmentsPage.addAmendmentButton().should('exist');
      amendmentsPage.addAmendmentButton().contains('Add an amendment request');
    });

    it('should display the Automatic approval for Cover end date AND Facility value', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;
      const expectedHeading = `Amendment ${ukefFacilityId}-001`;
      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityTabAmendments().click();
      amendmentsPage.findAmendmentRowIndex(expectedHeading).then((rowIndex) => {
        amendmentsPage.amendmentDetails.row(rowIndex).heading().should('have.attr', 'data-cy', `amendment--heading-${rowIndex}`);
        amendmentsPage.amendmentDetails.row(rowIndex).heading().should('contain', 'Amendment');
        amendmentsPage.amendmentDetails.row(rowIndex).effectiveDate().should('contain', fourDaysAgo.d_MMMM_yyyy);
        amendmentsPage.amendmentDetails.row(rowIndex).currentCoverEndDate().should('contain', oneMonth.dd_MMMM_yyyy);
        amendmentsPage.amendmentDetails.row(rowIndex).newCoverEndDate().should('contain', twoMonths.dd_MMMM_yyyy);
        amendmentsPage.amendmentDetails.row(rowIndex).ukefDecisionCoverEndDate().should('contain', UNDERWRITER_MANAGER_DECISIONS.AUTOMATIC_APPROVAL);

        amendmentsPage.amendmentDetails.row(rowIndex).currentFacilityValue().should('contain', 'GBP 12,345.00');
        amendmentsPage.amendmentDetails.row(rowIndex).newFacilityValue().should('contain', 'GBP 123.00');
        amendmentsPage.amendmentDetails.row(rowIndex).ukefDecisionFacilityValue().should('contain', UNDERWRITER_MANAGER_DECISIONS.AUTOMATIC_APPROVAL);
      });
    });

    it('should display amendment changed dates and values on deal and facility page', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;

      cy.visit(relative(`/case/${dealId}/deal`));
      caseDealPage.dealFacilitiesTable.row(facilityId).facilityTenor().should('have.text', amendedFacilityTenor).and('not.have.text', originalFacilityTenor);
      caseDealPage.dealFacilitiesTable.row(facilityId).facilityCoverEndDate().contains(twoMonths.d_MMMM_yyyy);
      caseDealPage.dealFacilitiesTable.row(facilityId).exportCurrency().contains(`${CURRENCY.GBP} 123.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).valueGBP().contains(`${CURRENCY.GBP} 123.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).exposure().contains(`${CURRENCY.GBP} 24.60`);
      caseDealPage.dealFacilitiesTable.row(facilityId).totalValue().contains(`${CURRENCY.GBP} 123.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).totalExposure().contains(`${CURRENCY.GBP} 24.60`);

      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityValueExportCurrency().contains(`${CURRENCY.GBP} 123.00`);
      facilityPage.facilityValueGbp().contains(`${CURRENCY.GBP} 123.00`);
      facilityPage.facilityMaximumUkefExposure().contains(`${CURRENCY.GBP} 24.60`);

      facilityPage.facilityCoverEndDate().contains(twoMonths.d_MMMM_yyyy);
      facilityPage.facilityTenor().should('have.text', amendedFacilityTenor).and('not.have.text', originalFacilityTenor);
    });
  });

  describe('Amendment details - Change the Cover End Date', () => {
    let dealId;
    let ukefFacilityId;
    const dealFacilities = [];

    before(() => {
      return cy.insertOneDeal(MOCK_DEAL_AIN, BANK1_MAKER1).then((insertedDeal) => {
        dealId = insertedDeal?._id || insertedDeal?.deal?._id;

        const { dealType, mockFacilities } = MOCK_DEAL_AIN;

        return cy.createFacilities(dealId, [mockFacilities[0]], BANK1_MAKER1).then((createdFacilities) => {
          dealFacilities.push(...createdFacilities);
          ukefFacilityId = createdFacilities[0]?.ukefFacilityId;

          return cy.submitDeal(dealId, dealType, PIM_USER_1);
        });
      });
    });

    after(() => {
      cy.deleteDeals(dealId, ADMIN);
      dealFacilities.forEach((facility) => {
        cy.deleteFacility(facility._id, BANK1_MAKER1);
      });
    });

    it('should display facility details and values on deal and facility page', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;

      cy.visit(relative(`/case/${dealId}/deal`));
      caseDealPage.dealFacilitiesTable.row(facilityId).facilityTenor().contains(facilityTenor);
      caseDealPage.dealFacilitiesTable.row(facilityId).facilityCoverEndDate().contains(oneMonth.d_MMMM_yyyy);
      caseDealPage.dealFacilitiesTable.row(facilityId).exportCurrency().contains(`${CURRENCY.GBP} 12,345.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).valueGBP().contains(`${CURRENCY.GBP} 12,345.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).exposure().contains(`${CURRENCY.GBP} 2,469.00`);

      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityValueExportCurrency().contains(`${CURRENCY.GBP} 12,345.00`);
      facilityPage.facilityValueGbp().contains(`${CURRENCY.GBP} 12,345.00`);
      facilityPage.facilityMaximumUkefExposure().contains(`${CURRENCY.GBP} 2,469.00`);

      facilityPage.facilityCoverEndDate().contains(oneMonth.d_MMMM_yyyy);
      facilityPage.facilityTenor().contains(facilityTenor);
    });

    it('should take you to `Check your answers` page', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;
      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityTabAmendments().click();
      amendmentsPage.addAmendmentButton().should('exist');
      amendmentsPage.addAmendmentButton().contains('Add an amendment request');
      amendmentsPage.addAmendmentButton().click();
      cy.url().should('contain', 'request-date');

      cy.completeDateFormFields({ idPrefix: 'amendment--request-date' });

      cy.clickContinueButton();

      cy.url().should('contain', 'request-approval');
      // automatic approval
      amendmentsPage.amendmentRequestApprovalNo().click();
      cy.clickContinueButton();
      cy.url().should('contain', 'amendment-effective-date');

      cy.completeDateFormFields({ idPrefix: 'amendment--effective-date', date: fourDaysAgo.date });

      cy.clickContinueButton();

      cy.url().should('contain', 'amendment-options');
      amendmentsPage.amendmentCoverEndDateCheckbox().should('not.be.checked');
      amendmentsPage.amendmentFacilityValueCheckbox().should('not.be.checked');

      // update the cover end date only
      amendmentsPage.amendmentCoverEndDateCheckbox().click();
      amendmentsPage.amendmentCoverEndDateCheckbox().should('be.checked');
      amendmentsPage.amendmentFacilityValueCheckbox().should('not.be.checked');
      cy.clickContinueButton();

      cy.url().should('contain', 'cover-end-date');

      cy.completeDateFormFields({ idPrefix: 'amendment--cover-end-date', date: twoMonths.date });

      cy.clickContinueButton();

      cy.url().should('contain', 'check-answers');
    });

    it('should validate the content on `Check your answers` page', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;
      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityTabAmendments().click();
      cy.clickContinueButton();
      cy.url().should('contain', 'request-date');
      cy.clickContinueButton();
      cy.url().should('contain', 'request-approval');
      cy.clickContinueButton();
      cy.url().should('contain', 'amendment-effective-date');
      cy.clickContinueButton();
      cy.url().should('contain', 'amendment-options');
      amendmentsPage.amendmentCoverEndDateCheckbox().should('be.checked');
      amendmentsPage.amendmentFacilityValueCheckbox().should('not.be.checked');
      cy.clickContinueButton();
      cy.url().should('contain', 'cover-end-date');
      cy.clickContinueButton();

      cy.url().should('contain', 'check-answers');
      amendmentsPage.amendmentAnswerBankRequestDate().should('contain', today.dayLong);
      amendmentsPage.amendmentAnswerRequireApproval().should('contain', 'No');
      amendmentsPage.amendmentAnswerEffectiveDate().should('contain', fourDaysAgo.dayLong);
      amendmentsPage.amendmentAnswerCoverEndDate().should('contain', twoMonths.dd_MMM_yyyy);

      cy.clickContinueButton();
      amendmentsPage.addAmendmentButton().should('exist');
      amendmentsPage.addAmendmentButton().contains('Add an amendment request');
    });

    it('should display the Automatic approval for Cover end date', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;
      const expectedHeading = `Amendment ${ukefFacilityId}-001`;
      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityTabAmendments().click();
      amendmentsPage.findAmendmentRowIndex(expectedHeading).then((rowIndex) => {
        amendmentsPage.amendmentDetails.row(rowIndex).heading().should('have.attr', 'data-cy', `amendment--heading-${rowIndex}`);
        amendmentsPage.amendmentDetails.row(rowIndex).heading().should('contain', 'Amendment');
        amendmentsPage.amendmentDetails.row(rowIndex).effectiveDate().should('contain', fourDaysAgo.d_MMMM_yyyy);
        amendmentsPage.amendmentDetails.row(rowIndex).currentCoverEndDate().should('contain', oneMonth.dd_MMMM_yyyy);
        amendmentsPage.amendmentDetails.row(rowIndex).newCoverEndDate().should('contain', twoMonths.dd_MMMM_yyyy);
        amendmentsPage.amendmentDetails.row(rowIndex).ukefDecisionCoverEndDate().should('contain', UNDERWRITER_MANAGER_DECISIONS.AUTOMATIC_APPROVAL);

        amendmentsPage.amendmentDetails.row(rowIndex).currentFacilityValue().should('not.exist');
        amendmentsPage.amendmentDetails.row(rowIndex).newFacilityValue().should('not.exist');
        amendmentsPage.amendmentDetails.row(rowIndex).ukefDecisionFacilityValue().should('not.exist');
      });
    });

    it('should display amendment changed dates on deal and facility page', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;

      getAmendedTenor(facilityId).as('amendedTenor');

      cy.visit(relative(`/case/${dealId}/deal`));
      cy.get('@amendedTenor').then((tenor) => caseDealPage.dealFacilitiesTable.row(facilityId).facilityTenor().should('have.text', tenor));
      caseDealPage.dealFacilitiesTable.row(facilityId).facilityCoverEndDate().contains(twoMonths.d_MMMM_yyyy);
      caseDealPage.dealFacilitiesTable.row(facilityId).exportCurrency().contains(`${CURRENCY.GBP} 12,345.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).valueGBP().contains(`${CURRENCY.GBP} 12,345.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).exposure().contains(`${CURRENCY.GBP} 2,469.00`);

      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityValueExportCurrency().contains(`${CURRENCY.GBP} 12,345.00`);
      facilityPage.facilityValueGbp().contains(`${CURRENCY.GBP} 12,345.00`);
      facilityPage.facilityMaximumUkefExposure().contains(`${CURRENCY.GBP} 2,469.00`);

      facilityPage.facilityCoverEndDate().contains(twoMonths.d_MMMM_yyyy);
      cy.get('@amendedTenor').then((tenor) => facilityPage.facilityTenor().should('have.text', tenor));
    });
  });

  describe('Amendment details - Change the Facility Value', () => {
    let dealId;
    let ukefFacilityId;
    const dealFacilities = [];

    before(() => {
      return cy.insertOneDeal(MOCK_DEAL_AIN, BANK1_MAKER1).then((insertedDeal) => {
        dealId = insertedDeal?._id || insertedDeal?.deal?._id;

        const { dealType, mockFacilities } = MOCK_DEAL_AIN;

        return cy.createFacilities(dealId, [mockFacilities[0]], BANK1_MAKER1).then((createdFacilities) => {
          dealFacilities.push(...createdFacilities);
          ukefFacilityId = createdFacilities[0]?.ukefFacilityId;

          return cy.submitDeal(dealId, dealType, PIM_USER_1);
        });
      });
    });

    after(() => {
      cy.deleteDeals(dealId, ADMIN);
      dealFacilities.forEach((facility) => {
        cy.deleteFacility(facility._id, BANK1_MAKER1);
      });
    });

    it('should display facility details and values on deal and facility page', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;

      cy.visit(relative(`/case/${dealId}/deal`));
      caseDealPage.dealFacilitiesTable.row(facilityId).facilityTenor().contains(facilityTenor);
      caseDealPage.dealFacilitiesTable.row(facilityId).facilityCoverEndDate().contains(oneMonth.d_MMMM_yyyy);
      caseDealPage.dealFacilitiesTable.row(facilityId).exportCurrency().contains(`${CURRENCY.GBP} 12,345.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).valueGBP().contains(`${CURRENCY.GBP} 12,345.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).exposure().contains(`${CURRENCY.GBP} 2,469.00`);

      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityValueExportCurrency().contains(`${CURRENCY.GBP} 12,345.00`);
      facilityPage.facilityValueGbp().contains(`${CURRENCY.GBP} 12,345.00`);
      facilityPage.facilityMaximumUkefExposure().contains(`${CURRENCY.GBP} 2,469.00`);

      facilityPage.facilityCoverEndDate().contains(oneMonth.d_MMMM_yyyy);
      facilityPage.facilityTenor().contains(facilityTenor);
    });

    it('should take you to `Check your answers page` page', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;
      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityTabAmendments().click();
      amendmentsPage.addAmendmentButton().should('exist');
      amendmentsPage.addAmendmentButton().contains('Add an amendment request');
      amendmentsPage.addAmendmentButton().click();
      cy.url().should('contain', 'request-date');

      cy.completeDateFormFields({ idPrefix: 'amendment--request-date' });

      cy.clickContinueButton();

      cy.url().should('contain', 'request-approval');
      // automatic approval
      amendmentsPage.amendmentRequestApprovalNo().click();
      cy.clickContinueButton();
      cy.url().should('contain', 'amendment-effective-date');

      cy.completeDateFormFields({ idPrefix: 'amendment--effective-date', date: fourDaysAgo.date });

      cy.clickContinueButton();

      cy.url().should('contain', 'amendment-options');
      amendmentsPage.amendmentCoverEndDateCheckbox().should('not.be.checked');
      amendmentsPage.amendmentFacilityValueCheckbox().should('not.be.checked');

      // update the facility value
      amendmentsPage.amendmentFacilityValueCheckbox().click();
      amendmentsPage.amendmentCoverEndDateCheckbox().should('not.be.checked');
      amendmentsPage.amendmentFacilityValueCheckbox().should('be.checked');
      cy.clickContinueButton();

      cy.url().should('contain', 'facility-value');
      amendmentsPage.amendmentCurrentFacilityValue().should('contain', '12,345.00');
      cy.keyboardInput(amendmentsPage.amendmentFacilityValueInput(), '123');

      cy.clickContinueButton();
      cy.url().should('contain', 'check-answers');
    });

    it('should validate the content on `Check your answers` page', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;
      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityTabAmendments().click();
      cy.clickContinueButton();
      cy.url().should('contain', 'request-date');
      cy.clickContinueButton();
      cy.url().should('contain', 'request-approval');
      cy.clickContinueButton();
      cy.url().should('contain', 'amendment-effective-date');
      cy.clickContinueButton();
      cy.url().should('contain', 'amendment-options');
      amendmentsPage.amendmentCoverEndDateCheckbox().should('not.be.checked');
      amendmentsPage.amendmentFacilityValueCheckbox().should('be.checked');
      cy.clickContinueButton();
      cy.url().should('contain', 'facility-value');
      cy.clickContinueButton();
      cy.url().should('contain', 'check-answers');

      amendmentsPage.amendmentAnswerBankRequestDate().should('contain', today.dayLong);
      amendmentsPage.amendmentAnswerRequireApproval().should('contain', 'No');
      amendmentsPage.amendmentAnswerFacilityValue().should('contain', 'GBP 123.00');

      cy.clickContinueButton();
      amendmentsPage.addAmendmentButton().should('exist');
      amendmentsPage.addAmendmentButton().contains('Add an amendment request');
    });

    it('should display the Automatic approval for Facility value', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;
      const expectedHeading = `Amendment ${ukefFacilityId}-001`;
      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityTabAmendments().click();
      amendmentsPage.findAmendmentRowIndex(expectedHeading).then((rowIndex) => {
        amendmentsPage.amendmentDetails.row(rowIndex).heading().should('have.attr', 'data-cy', `amendment--heading-${rowIndex}`);
        amendmentsPage.amendmentDetails.row(rowIndex).heading().should('contain', 'Amendment');
        amendmentsPage.amendmentDetails.row(rowIndex).effectiveDate().should('contain', fourDaysAgo.d_MMMM_yyyy);
        amendmentsPage.amendmentDetails.row(rowIndex).currentCoverEndDate().should('not.exist');
        amendmentsPage.amendmentDetails.row(rowIndex).newCoverEndDate().should('not.exist');
        amendmentsPage.amendmentDetails.row(rowIndex).ukefDecisionCoverEndDate().should('not.exist');

        amendmentsPage.amendmentDetails.row(rowIndex).currentFacilityValue().should('contain', 'GBP 12,345.00');
        amendmentsPage.amendmentDetails.row(rowIndex).newFacilityValue().should('contain', 'GBP 123.00');
        amendmentsPage.amendmentDetails.row(rowIndex).ukefDecisionFacilityValue().should('contain', UNDERWRITER_MANAGER_DECISIONS.AUTOMATIC_APPROVAL);
      });
    });

    it('should display amendment changed values on deal and facility page', () => {
      cy.login(PIM_USER_1);
      const facilityId = dealFacilities[0]._id;

      cy.visit(relative(`/case/${dealId}/deal`));
      caseDealPage.dealFacilitiesTable.row(facilityId).facilityTenor().contains(facilityTenor);
      caseDealPage.dealFacilitiesTable.row(facilityId).facilityCoverEndDate().contains(oneMonth.d_MMMM_yyyy);
      caseDealPage.dealFacilitiesTable.row(facilityId).exportCurrency().contains(`${CURRENCY.GBP} 123.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).valueGBP().contains(`${CURRENCY.GBP} 123.00`);
      caseDealPage.dealFacilitiesTable.row(facilityId).exposure().contains(`${CURRENCY.GBP} 24.60`);

      cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

      facilityPage.facilityValueExportCurrency().contains(`${CURRENCY.GBP} 123.00`);
      facilityPage.facilityValueGbp().contains(`${CURRENCY.GBP} 123.00`);
      facilityPage.facilityMaximumUkefExposure().contains(`${CURRENCY.GBP} 24.60 as at ${fourDaysAgo.d_MMMM_yyyy}`);

      facilityPage.facilityCoverEndDate().contains(oneMonth.d_MMMM_yyyy);
      facilityPage.facilityTenor().contains(facilityTenor);
    });
  });
});
