import { MOCK_DEAL_AIN } from '@ukef/dtfs2-common/test-helpers';
import relative from '../../../../relativeURL';
import { errorSummary } from '../../../../partials';
import { tfmPages as pages } from '../../../../pages';
import { BUSINESS_SUPPORT_USER_1, BANK1_MAKER1, ADMIN, RISK_MANAGER_1 } from '../../../../../../../e2e-fixtures';

const CONSTANTS = require('../../../../../fixtures/constants');

context('Exporter Party URN - User can add, edit, confirm and submit URN to the TFM', () => {
  let dealId;
  const dealFacilities = [];
  const party = CONSTANTS.PARTIES.EXPORTER;
  const mockUrn = CONSTANTS.PARTY_URN.INVALID;
  const partyUrn = CONSTANTS.PARTY_URN.VALID;

  // Submit a deal with facilities
  before(() => {
    cy.insertOneDeal(MOCK_DEAL_AIN, BANK1_MAKER1).then((insertedDeal) => {
      dealId = insertedDeal._id;

      const { dealType, mockFacilities } = MOCK_DEAL_AIN;

      cy.createFacilities(dealId, mockFacilities, BANK1_MAKER1).then((createdFacilities) => {
        dealFacilities.push(...createdFacilities);
      });

      cy.submitDeal(dealId, dealType, BUSINESS_SUPPORT_USER_1);
    });
  });

  // Delete deal and facilities post E2E
  after(() => {
    cy.deleteDeals(dealId, ADMIN);
    dealFacilities.forEach((facility) => {
      cy.deleteFacility(facility._id, BANK1_MAKER1);
    });
  });

  describe('Exporter party', () => {
    /**
     * Only TFM users in `BUSINESS_SUPPORT` team can add/edit
     * or confirm party URN.
     */
    describe('when the TFM user is in `BUSINESS_SUPPORT` team', () => {
      beforeEach(() => {
        cy.login(BUSINESS_SUPPORT_USER_1);
        cy.visit(relative(`/case/${dealId}/parties`));
      });

      it('should render edit page', () => {
        pages.partiesPage.exporterEditLink().click();

        cy.url().should('eq', relative(`/case/${dealId}/parties/${party}`));
        pages.partiesPage.exporterEditLink().should('not.exist');

        pages.exporterPage.urnInput().should('exist');
        pages.exporterPage.heading().should('have.text', 'Edit exporter details');

        pages.exporterPage.saveButton().should('exist');
        pages.exporterPage.closeLink().should('exist');

        // Go back
        pages.exporterPage.closeLink().click();
        cy.url().should('eq', relative(`/case/${dealId}/parties`));
      });

      it('should have the back link', () => {
        pages.partiesPage.exporterEditLink().click();
        cy.url().should('eq', relative(`/case/${dealId}/parties/${party}`));

        cy.clickBackLink();
        cy.url().should('eq', relative(`/case/${dealId}/parties`));
      });

      it('should throw an error upon validation failure', () => {
        pages.partiesPage.exporterEditLink().click();
        pages.exporterPage.urnInput().clear();

        pages.exporterPage.saveButton().click();

        cy.url().should('eq', relative(`/case/${dealId}/parties/${party}`));
        errorSummary().contains('Enter a unique reference number');
        pages.exporterPage.urnError().contains('Enter a unique reference number');

        pages.exporterPage.urnInput().clear();
        cy.keyboardInput(pages.exporterPage.urnInput(), 'test');

        pages.exporterPage.saveButton().click();

        cy.url().should('eq', relative(`/case/${dealId}/parties/${party}`));
        errorSummary().contains('Enter a minimum of 3 numbers');
        pages.exporterPage.urnError().contains('Enter a minimum of 3 numbers');

        cy.keyboardInput(pages.exporterPage.urnInput().clear(), '12');
        pages.exporterPage.saveButton().click();

        cy.url().should('eq', relative(`/case/${dealId}/parties/${party}`));
        errorSummary().contains('Enter a minimum of 3 numbers');
        pages.exporterPage.urnError().contains('Enter a minimum of 3 numbers');

        cy.keyboardInput(pages.exporterPage.urnInput().clear(), 'ABC123');
        pages.exporterPage.saveButton().click();

        cy.url().should('eq', relative(`/case/${dealId}/parties/${party}`));
        errorSummary().contains('Enter a minimum of 3 numbers');
        pages.exporterPage.urnError().contains('Enter a minimum of 3 numbers');

        cy.keyboardInput(pages.exporterPage.urnInput().clear(), '"!£!"£!"£!"£');
        pages.exporterPage.saveButton().click();

        cy.url().should('eq', relative(`/case/${dealId}/parties/${party}`));
        errorSummary().contains('Enter a minimum of 3 numbers');
        pages.exporterPage.urnError().contains('Enter a minimum of 3 numbers');

        cy.keyboardInput(pages.exporterPage.urnInput().clear(), '1234!');
        pages.exporterPage.saveButton().click();

        cy.url().should('eq', relative(`/case/${dealId}/parties/${party}`));
        errorSummary().contains('Enter a minimum of 3 numbers');
        pages.exporterPage.urnError().contains('Enter a minimum of 3 numbers');

        cy.keyboardInput(pages.exporterPage.urnInput().clear(), ' ');
        pages.exporterPage.saveButton().click();

        cy.url().should('eq', relative(`/case/${dealId}/parties/${party}`));
        errorSummary().contains('Enter a minimum of 3 numbers');
        pages.exporterPage.urnError().contains('Enter a minimum of 3 numbers');
      });

      it('should re-direct to non-existent party urn page', () => {
        pages.partiesPage.exporterEditLink().click();
        pages.exporterPage.urnInput().clear();
        cy.keyboardInput(pages.exporterPage.urnInput(), mockUrn);

        pages.exporterPage.saveButton().click();

        pages.partiesPage.nonExistentHeading().should('exist');
      });

      it('should re-direct to summary page', () => {
        pages.partiesPage.exporterEditLink().click();
        pages.exporterPage.urnInput().clear();
        cy.keyboardInput(pages.exporterPage.urnInput(), partyUrn);

        pages.exporterPage.saveButton().click();

        pages.partiesPage.partyUrnSummaryTable().should('exist');
        cy.url().should('eq', relative(`/case/${dealId}/parties/${party}/summary/${partyUrn}`));
      });

      it('should submit the party URN to TFM', () => {
        pages.partiesPage.exporterEditLink().click();
        pages.exporterPage.urnInput().clear();
        cy.keyboardInput(pages.exporterPage.urnInput(), partyUrn);

        pages.exporterPage.saveButton().click();

        pages.partiesPage.partyUrnSummaryTable().should('exist');
        cy.url().should('eq', relative(`/case/${dealId}/parties/${party}/summary/${partyUrn}`));

        pages.exporterPage.saveButton().click();
        cy.url().should('eq', relative(`/case/${dealId}/parties`));

        cy.assertText(pages.exporterPage.uniqueRef(), partyUrn);

        pages.partiesPage.exporterEditLink().click();
        pages.exporterPage
          .urnInput()
          .invoke('val')
          .then((value) => {
            expect(value.trim()).equal(partyUrn);
          });
      });
    });
  });

  describe('when the TFM user is NOT in `BUSINESS_SUPPORT` team', () => {
    beforeEach(() => {
      cy.login(RISK_MANAGER_1);
    });

    it('ensure user cannot add or edit party URN', () => {
      cy.visit(`/case/${dealId}/parties`);
      pages.partiesPage.exporterEditLink().should('not.exist');
    });

    it('ensure user cannot manually visit the party URN page', () => {
      cy.visit(`/case/${dealId}/parties/${party}`, { failOnStatusCode: false });
      cy.url().should('eq', relative('/not-found'));
    });

    it('ensure user cannot confirm party URN', () => {
      cy.visit(`/case/${dealId}/parties/${party}/summary/${mockUrn}`, { failOnStatusCode: false });
      pages.partiesPage.partyUrnSummaryTable().should('not.exist');
    });

    it('ensure user cannot manually visit the party URN summary page', () => {
      cy.visit(`/case/${dealId}/parties/${party}/summary/${mockUrn}`, { failOnStatusCode: false });
      cy.url().should('eq', relative('/not-found'));
    });
  });
});
