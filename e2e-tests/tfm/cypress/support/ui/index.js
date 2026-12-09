import './amendments';
import './facilities';
import './deals';
import './click-events';
import './utilisation-report';
import './user';
import { login } from './logIn';

Cypress.Commands.add('login', login);
