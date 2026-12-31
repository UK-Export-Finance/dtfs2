import jquery from 'jquery';
import * as MOJFrontend from '@ministryofjustice/frontend';

const init = () => {
  window.$ = jquery;

  MOJFrontend.initAll();

  window.MOJFrontend = MOJFrontend;
};

init();
