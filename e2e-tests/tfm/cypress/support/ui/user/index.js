import { checkUsernameText } from './check-username-text';
import { signOut } from './sign-out';
import { visitLandingPage } from './visit-landing-page';

Cypress.Commands.add('checkUsernameText', checkUsernameText);
Cypress.Commands.add('signOut', signOut);
Cypress.Commands.add('visitLandingPage', visitLandingPage);
