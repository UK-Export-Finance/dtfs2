import jQuery from 'jquery';
import MOJFrontend, { initAll } from '@ministryofjustice/frontend';

const init = () => {
  window.$ = jQuery;

  initAll();

  window.MOJFrontend = MOJFrontend;
};

init();
