import { MOCK_DEAL_AIN, tomorrow } from '@ukef/dtfs2-common/test-helpers';
import { ADMIN, BANK1_MAKER1 } from '../../../../../../../e2e-fixtures';
import USERS from '../../../../../fixtures/users';
import { tfmPages } from '../../../../pages';
import relative from '../../../../relativeURL';

describe('SSO amendment decision permissions', () => {
  let dealId;
  const dealFacilities = [];
  const roles = [
    { user: USERS.PIM_USER_1, canAssign: false, canDecide: false, canAddBankDecision: true },
    { user: USERS.BUSINESS_SUPPORT_USER_1, canAssign: false, canDecide: false, canAddBankDecision: false },
    { user: USERS.UNDERWRITING_SUPPORT_1, canAssign: false, canDecide: false, canAddBankDecision: false },
    { user: USERS.UNDERWRITER_1, canAssign: true, canDecide: false, canAddBankDecision: false },
    { user: USERS.UNDERWRITER_MANAGER_1, canAssign: true, canDecide: true, canAddBankDecision: false },
    { user: USERS.RISK_MANAGER_1, canAssign: false, canDecide: false, canAddBankDecision: false },
    { user: USERS.PDC_READ, canAssign: false, canDecide: false, canAddBankDecision: false },
    { user: USERS.PDC_RECONCILE, canAssign: false, canDecide: false, canAddBankDecision: false },
    { user: USERS.PIM_PDC_RECONCILE, canAssign: false, canDecide: false, canAddBankDecision: true },
  ];

  before(() => {
    cy.insertOneDeal(MOCK_DEAL_AIN, BANK1_MAKER1).then((insertedDeal) => {
      dealId = insertedDeal._id;

      const { dealType, mockFacilities } = MOCK_DEAL_AIN;
      cy.createFacilities(dealId, [mockFacilities[0]], BANK1_MAKER1).then((createdFacilities) => {
        dealFacilities.push(...createdFacilities);
      });

      cy.submitDeal(dealId, dealType, USERS.PIM_USER_1);
    });

    cy.login({ user: USERS.PIM_USER_1 });

    cy.then(() => {
      cy.visit(relative(`/case/${dealId}/facility/${dealFacilities[0]._id}`));
    });

    tfmPages.facilityPage.facilityTabAmendments().click();
    tfmPages.amendmentsPage.addAmendmentButton().should('exist').click();

    cy.completeDateFormFields({ idPrefix: 'amendment--request-date' });
    cy.clickContinueButton();

    tfmPages.amendmentsPage.amendmentRequestApprovalYes().click();
    cy.clickContinueButton();

    tfmPages.amendmentsPage.amendmentCoverEndDateCheckbox().click();
    tfmPages.amendmentsPage.amendmentFacilityValueCheckbox().click();
    cy.clickContinueButton();

    cy.completeDateFormFields({ idPrefix: 'amendment--cover-end-date', day: tomorrow.dayLong });
    cy.clickContinueButton();

    cy.keyboardInput(tfmPages.amendmentsPage.amendmentFacilityValueInput(), '123');
    cy.clickContinueButton();
    cy.url().should('contain', 'check-answers');
    cy.clickContinueButton();

    cy.signOut();
  });

  after(() => {
    cy.deleteDeals(dealId, ADMIN);
    dealFacilities.forEach((facility) => {
      cy.deleteFacility(facility._id, BANK1_MAKER1);
    });
  });

  roles.forEach(({ user, canAssign, canDecide }) => {
    it(`should show the correct amendment review actions for ${user.username} before the UKEF decision`, () => {
      cy.login({ user });

      cy.visit(relative(`/case/${dealId}/underwriting`));

      tfmPages.underwritingPage.amendmentHeading().should('exist');
      tfmPages.underwritingPage.amendmentAddLeadUnderwriterLink().should(canAssign ? 'exist' : 'not.exist');
      tfmPages.underwritingPage.addAmendmentUnderwriterManagerDecisionButton().should(canDecide ? 'exist' : 'not.exist');
      tfmPages.underwritingPage.addBankDecisionLink().should('not.exist');
      tfmPages.underwritingPage.bankDecisionDependent().should('exist');
    });
  });

  it('should submit an underwriter manager decision', () => {
    cy.login({ user: USERS.UNDERWRITER_MANAGER_1 });

    cy.visit(relative(`/case/${dealId}/underwriting`));

    tfmPages.underwritingPage.addAmendmentUnderwriterManagerDecisionButton().should('exist').click({ force: true });

    tfmPages.amendmentsPage.underWriterManagerDecisionRadioInputDecline().click();
    cy.clickContinueButton();

    tfmPages.amendmentsPage.underWriterManagerDecisionRadioInputApproveWithConditions().click();
    cy.clickContinueButton();

    cy.keyboardInput(tfmPages.amendmentsPage.amendmentsManagersDecisionConditions(), 'Conditions');
    cy.keyboardInput(tfmPages.amendmentsPage.amendmentsManagersDecisionReasons(), 'Reasons');
    cy.keyboardInput(tfmPages.amendmentsPage.amendmentsManagersDecisionComments(), 'Comments');
    cy.clickContinueButton();

    tfmPages.amendmentsPage.amendmentSendToBankButton().should('exist').click();
  });

  roles.forEach(({ user, canAddBankDecision }) => {
    it(`should show the correct bank decision action for ${user.username} after the UKEF decision`, () => {
      cy.login({ user });

      cy.visit(relative(`/case/${dealId}/underwriting`));

      tfmPages.underwritingPage.amendmentHeading().should('exist');
      tfmPages.underwritingPage.addAmendmentUnderwriterManagerDecisionButton().should('not.exist');
      tfmPages.underwritingPage.addBankDecisionLink().should(canAddBankDecision ? 'exist' : 'not.exist');
    });
  });
});
