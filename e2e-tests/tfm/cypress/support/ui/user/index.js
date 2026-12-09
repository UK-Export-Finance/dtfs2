import { checkUsernameText } from './check-username-text';
import { signOut } from './sign-out';

Cypress.Commands.add('checkUsernameText', checkUsernameText);
Cypress.Commands.add('signOut', signOut);
