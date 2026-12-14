import relative from '../../relativeURL';
import { tfmPages as pages } from '../../pages';

context('TFM footer', () => {
  it('Footer is visible and contains specific links', () => {
    cy.visitLandingPage();
    pages.footer.footer().should('exist');
    pages.footer.contactUs().contains('Contact us');
    pages.footer.accessibilityLink().should('exist');
    pages.footer.cookiesLink().should('exist');
  });

  it('Footer accessibility link takes you to accessibility statement page', () => {
    cy.visitLandingPage();
    pages.footer.accessibilityLink().click();
    cy.url().should('eq', relative('/accessibility-statement'));
  });

  it('Footer cookies link takes you to cookies statement page', () => {
    cy.visitLandingPage();
    pages.footer.cookiesLink().click();
    cy.url().should('eq', relative('/cookies'));
  });
});
