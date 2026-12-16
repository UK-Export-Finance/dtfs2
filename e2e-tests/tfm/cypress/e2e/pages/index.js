import landingPage from './landingPage';
import dealsPage from './dealsPage';
import caseDealPage from './caseDealPage';
import partiesPage from './partiesPage';
import exporterPage from './exporterPage';
import buyerPage from './buyerPage';
import agentPage from './agentPage';
import indemnifierPage from './indemnifierPage';
import bondIssuerPage from './bondIssuerPage';
import bondBeneficiaryPage from './bondBeneficiaryPage';
import facilityPage from './facilityPage';
import tasksPage from './tasksPage';
import taskPage from './taskPage';
import documentsPage from './documentsPage';
import underwritingPricingAndRiskPage from './underwriting/pricingAndRiskPage';
import underwritingPricingAndRiskEditPage from './underwriting/pricingAndRiskEditPage';
import underwritingLossGivenDefaultPage from './underwriting/lossGivenDefaultPage';
import underwritingProbabilityOfDefaultPage from './underwriting/probabilityOfDefaultPage';
import leadUnderwriterPage from './underwriting/leadUnderwriterPage';
import managersDecisionPage from './underwriting/managersDecisionPage';
import facilityRiskProfilePage from './underwriting/facilityRiskProfilePage';
import underwritingPage from './underwriting/underwritingPage';
import { facilitiesPage } from './facilitiesPage';
import amendmentsPage from './amendments/amendmentsPage';
import feedbackPage from './feedbackPage';
import footer from './footer';
import activitiesPage from './activities/activitiesPage';
import reasonForCancellingPage from './deal-cancellation/reason-for-cancelling';
import checkDetails from './deal-cancellation/check-details';
import { utilisationReportPages } from './utilisation-reports';
import { autoCompleteField } from './autoCompleteField';
import userLoggedOutPage from './userLoggedOutPage';
import problemWithServicePage from './problemWithServicePage';

export const tfmPages = {
  landingPage,
  dealsPage,
  caseDealPage,
  partiesPage,
  exporterPage,
  buyerPage,
  agentPage,
  indemnifierPage,
  bondIssuerPage,
  bondBeneficiaryPage,
  facilityPage,
  tasksPage,
  taskPage,
  documentsPage,
  underwritingPricingAndRiskPage,
  underwritingPricingAndRiskEditPage,
  underwritingLossGivenDefaultPage,
  underwritingProbabilityOfDefaultPage,
  leadUnderwriterPage,
  managersDecisionPage,
  facilityRiskProfilePage,
  facilitiesPage,
  feedbackPage,
  underwritingPage,
  amendmentsPage,
  footer,
  activitiesPage,
  reasonForCancellingPage,
  checkDetails,
  ...utilisationReportPages,
  autoCompleteField,
  userLoggedOutPage,
  problemWithServicePage,
};
