import jQuery from 'jquery';
import * as MOJFrontend from '@ministryofjustice/frontend';

const init = () => {
  window.$ = jQuery;

  MOJFrontend.initAll();

  window.MOJFrontend = MOJFrontend;
};

init();
