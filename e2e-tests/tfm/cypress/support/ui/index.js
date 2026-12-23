import './amendments';
import './facilities';
import './deals';
import './click-events';
import './utilisation-report';
import { loginMultipleSessions } from './login-multiple-sessions';

Cypress.Commands.add('login', require('./logIn'));

Cypress.Commands.add('loginMultipleSessions', loginMultipleSessions);
