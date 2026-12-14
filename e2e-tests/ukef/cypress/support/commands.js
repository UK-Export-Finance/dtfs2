import 'cypress-file-upload';
import './click-events';
import { submitDealCancellation } from './trade-finance-manager-ui/submit-deal-cancellation';
import { submitTfmAmendment } from './trade-finance-manager-ui/submit-tfm-amendment';
import { tfmLogin } from './trade-finance-manager-ui/login';
import { visitTfmLandingPage } from './trade-finance-manager-ui/visit-landing-page';
import { checkAmendmentDetailsEligibilityTable } from './trade-finance-manager-ui/check-amendment-details-eligibility-table';
import { makerLoginSubmitGefDealForReview } from './portal/makerLoginSubmitGefDealForReview';
import { checkerLoginSubmitGefDealToUkef } from './portal/checkerLoginSubmitGefDealToUkef';
import { makerSubmitDealForReview } from './portal/makerSubmitDealForReview';
import { checkerSubmitDealToUkef } from './portal/checkerSubmitDealToUkef';
import { getOneDeal } from './portal-api/getOneDeal';
import { getOneGefDeal } from './portal-api/getOneGefDeal';
import { clearSessionCookies } from './utils/clearSessionCookies';
import { getAmendmentIdFromUrl } from './utils/getAmendmentIdFromUrl';
import { makerSubmitPortalAmendmentForReview } from './gef/makerSubmitPortalAmendmentForReview';
import { loginAndSubmitPortalAmendmentRequestToUkef } from './gef/loginAndSubmitPortalAmendmentRequestToUkef';
import { makerMakesPortalAmendmentRequest } from './gef/makerMakesPortalAmendmentRequest';
import { makerAndCheckerSubmitPortalAmendmentRequest } from './gef/makerAndCheckerSubmitPortalAmendmentRequest';
import { makerSubmitAmendmentForReviewAndCheckerReturnsToMaker } from './gef/makerSubmitAmendmentForReviewAndCheckerReturnsToMaker';
import { checkerReturnsAmendmentToMaker } from './gef/checkerReturnsAmendmentToMaker';
import { checkerSubmitsPortalAmendmentRequest } from './gef/checkerSubmitsPortalAmendmentRequest';
import { submitToUkefMultipleAmendmentsOnFacility } from './gef/submitToUkefMultipleAmendmentsOnFacility';
import { assertPrintDialogue } from './utils/assertPrintDialogue';
import { saveSession } from './utils/saveSession';
import { keyboardInput } from './utils/keyboardInput';
import { loginOTP } from './portal/loginOTP';
import { completeDateFormFields } from './portal/completeDateFormFields';

// Preserve session cookie
Cypress.Commands.add('saveSession', saveSession);
// Resets the session
Cypress.Commands.add('clearSessionCookies', clearSessionCookies);

Cypress.Commands.add('keyboardInput', keyboardInput);

// Assert an element has some exact text
Cypress.Commands.add('assertText', require('./utils/assertText'));

// Assert that the print dialogue is shown
Cypress.Commands.add('assertPrintDialogue', assertPrintDialogue);

// commands used to interact directly with portal-api
Cypress.Commands.add('insertManyDeals', require('./portal-api/insertManyDeals'));
Cypress.Commands.add('insertOneDeal', require('./portal-api/insertOneDeal'));
Cypress.Commands.add('insertManyGefDeals', require('./portal-api/insertManyGefDeals'));
Cypress.Commands.add('insertOneGefDeal', require('./portal-api/insertOneGefDeal'));

Cypress.Commands.add('createFacilities', require('./portal-api/createFacilities'));

Cypress.Commands.add('createGefFacilities', require('./portal-api/createGefFacilities'));
Cypress.Commands.add('updateGefDeal', require('./portal-api/updateGefDeal'));
// commands that abstract common tasks you might perform while clicking round the portal..
Cypress.Commands.add('login', require('./portal/logIn'));
Cypress.Commands.add('loginOTP', loginOTP);
Cypress.Commands.add('tfmLogin', tfmLogin);
Cypress.Commands.add('visitTfmLandingPage', visitTfmLandingPage);
Cypress.Commands.add('overridePortalUserSignInTokenWithValidTokenByUsername', require('./portal/overridePortalUserSignInTokenWithValidTokenByUsername'));
Cypress.Commands.add('overridePortalUserSignInOTPWithValidTokenByUsername', require('./portal/overridePortalUserSignInOTPWithValidTokenByUsername'));
Cypress.Commands.add('resetPortalUserStatusAndNumberOfSignInOTPs', require('./portal/resetPortalUserStatusAndNumberOfSignInOTPs'));
Cypress.Commands.add('getUserByUsername', require('./portal/getUserByUsername'));

Cypress.Commands.add('getOneDeal', getOneDeal);
Cypress.Commands.add('getOneGefDeal', getOneGefDeal);
Cypress.Commands.add('resetPortalUserStatusAndNumberOfSignInLinks', require('./portal/resetPortalUserStatusAndNumberOfSignInLinks'));
Cypress.Commands.add('enterUsernameAndPassword', require('./portal/enterUsernameAndPassword'));
Cypress.Commands.add('completeDateFormFields', completeDateFormFields);

Cypress.Commands.add('makerLoginSubmitGefDealForReview', makerLoginSubmitGefDealForReview);
Cypress.Commands.add('checkerLoginSubmitGefDealToUkef', checkerLoginSubmitGefDealToUkef);
Cypress.Commands.add('makerSubmitDealForReview', makerSubmitDealForReview);
Cypress.Commands.add('checkerSubmitDealToUkef', checkerSubmitDealToUkef);
Cypress.Commands.add('getAmendmentIdFromUrl', getAmendmentIdFromUrl);

Cypress.Commands.add('makerSubmitPortalAmendmentForReview', makerSubmitPortalAmendmentForReview);
Cypress.Commands.add('makerMakesPortalAmendmentRequest', makerMakesPortalAmendmentRequest);
Cypress.Commands.add('makerAndCheckerSubmitPortalAmendmentRequest', makerAndCheckerSubmitPortalAmendmentRequest);
Cypress.Commands.add('makerSubmitAmendmentForReviewAndCheckerReturnsToMaker', makerSubmitAmendmentForReviewAndCheckerReturnsToMaker);
Cypress.Commands.add('checkerSubmitsPortalAmendmentRequest', checkerSubmitsPortalAmendmentRequest);
Cypress.Commands.add('checkerReturnsAmendmentToMaker', checkerReturnsAmendmentToMaker);
Cypress.Commands.add('submitToUkefMultipleAmendmentsOnFacility', submitToUkefMultipleAmendmentsOnFacility);
Cypress.Commands.add('loginAndSubmitPortalAmendmentRequestToUkef', loginAndSubmitPortalAmendmentRequestToUkef);

Cypress.Commands.add('submitDealCancellation', submitDealCancellation);
Cypress.Commands.add('submitTfmAmendment', submitTfmAmendment);

Cypress.Commands.add('checkAmendmentDetailsEligibilityTable', checkAmendmentDetailsEligibilityTable);

Cypress.Commands.add('forceVisit', (url) => {
  cy.window().then((win) => win.open(url, '_self'));
});

Cypress.Commands.add('submitDeal', require('./trade-finance-manager-api/submitDeal'));
Cypress.Commands.add('submitManyDeals', require('./trade-finance-manager-api/submitManyDeals'));
