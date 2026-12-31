import { isPortalFacilityAmendmentsFeatureFlagEnabled, isTfmSsoFeatureFlagEnabled, isTfmApimGiftIntegrationEnabled } from './is-feature-flag-enabled';
import { withBooleanFeatureFlagTests } from './with-boolean-feature-flag.tests';

describe('is-feature-flag-enabled helpers', () => {
  withBooleanFeatureFlagTests({ featureFlagName: 'FF_PORTAL_FACILITY_AMENDMENTS_ENABLED', getFeatureFlagValue: isPortalFacilityAmendmentsFeatureFlagEnabled });
  withBooleanFeatureFlagTests({ featureFlagName: 'FF_TFM_SSO_ENABLED', getFeatureFlagValue: isTfmSsoFeatureFlagEnabled });
  withBooleanFeatureFlagTests({ featureFlagName: 'FF_TFM_APIM_GIFT_INTEGRATION_ENABLED', getFeatureFlagValue: isTfmApimGiftIntegrationEnabled });
});
