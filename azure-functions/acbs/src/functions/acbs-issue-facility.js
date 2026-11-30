/**
 * This function is an Azure Durable sub-orchestrator function.
 * This function cannot be invoked directly and is rather executed by an Azure durable orchestrator
 * function.
 *
 */

const df = require('durable-functions');
const retryOptions = require('../../helpers/retryOptions');
const mappings = require('../../mappings');
const CONSTANTS = require('../../constants');

df.app.orchestration('acbs-issue-facility', function* issueFacility(context) {
  const payload = context.df.input;
  const facilityId = payload?.facilityIdentifier;

  try {
    const { facilityIdentifier, facility, deal } = payload;

    if (facilityIdentifier.includes(CONSTANTS.DEAL.UKEF_ID.PENDING) || facilityIdentifier.includes(CONSTANTS.DEAL.UKEF_ID.TEST)) {
      throw new Error(`Invalid facility ID ${facilityIdentifier}`);
    }

    let facilityFee;
    // Constants declaration for mapping functions
    const acbsParties = {
      parties: {
        exporter: {},
      },
    };
    const facilitySnapshot = {
      tfm: {
        ...facility.tfm,
      },
      facilitySnapshot: {
        ...facility,
        currency: {
          id: facility.currencyCode,
        },
      },
      update: {},
    };

    if (facilityIdentifier) {
      // 1. GET Facility master record object
      const { acbsFacility, etag } = yield context.df.callActivityWithRetry('get-facility-master', retryOptions, { facilityIdentifier });

      if (acbsFacility && etag) {
        // 2.1. Create updated facility master record object
        const acbsFacilityMasterInput = mappings.facility.facilityUpdate(facilitySnapshot, acbsFacility, deal);

        // 2.2. PUT updated facility master record object
        const issuedFacilityMaster = yield context.df.callActivityWithRetry('update-facility-master', retryOptions, {
          facilityIdentifier,
          acbsFacilityMasterInput,
          updateType: CONSTANTS.FACILITY.OPERATION.ISSUE,
          etag,
        });

        // Records only created for `Issued` and `Activated` facilities only
        // Loan record consumes ACBS exporter ID, extracted from master facility record
        acbsParties.parties.exporter = {
          partyIdentifier: acbsFacility.dealBorrowerIdentifier,
        };
        facilitySnapshot.update = {
          ...acbsFacilityMasterInput,
        };

        // 3.1. Facility loan record
        const acbsFacilityLoanInput = mappings.facility.facilityLoan(deal, facilitySnapshot, acbsParties);

        // 3.2. Create facility loan record
        const facilityLoan = yield context.df.callActivityWithRetry('create-facility-loan', retryOptions, {
          facilityIdentifier,
          acbsFacilityLoanInput,
        });

        // 4.1. Map Facility fixed-fee / premium schedule record(s)
        const acbsFacilityFeeInput = mappings.facility.facilityFee(deal, facilitySnapshot);

        // 4.2. Facility fixed-fee record(s) creation
        if (Array.isArray(acbsFacilityFeeInput)) {
          facilityFee = [];

          for (let index = 0; index < acbsFacilityFeeInput.length; index++) {
            const input = acbsFacilityFeeInput[index];

            facilityFee.push(
              yield context.df.callActivityWithRetry('create-facility-fee', retryOptions, {
                facilityIdentifier,
                acbsFacilityFeeInput: input,
              }),
            );
          }
        } else {
          facilityFee = yield context.df.callActivityWithRetry('create-facility-fee', retryOptions, {
            facilityIdentifier,
            acbsFacilityFeeInput,
          });
        }

        return {
          facilityIdentifier,
          issuedFacilityMaster,
          facilityLoan,
          facilityFee,
        };
      }
    }

    throw new Error('Invalid argument set provided');
  } catch (error) {
    console.error('Error processing facility issuance for facility %s: %o', facilityId, error);
    throw new Error(`Error processing facility issuance for facility ${facilityId}: ${error}`);
  }
});
