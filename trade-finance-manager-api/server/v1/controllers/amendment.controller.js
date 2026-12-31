const { ObjectId } = require('mongodb');
const { generateTfmAuditDetails } = require('@ukef/dtfs2-common/change-stream');
const { canSendToAcbs, AMENDMENT_QUERIES, AMENDMENT_QUERY_STATUSES, isTfmApimGiftIntegrationEnabled } = require('@ukef/dtfs2-common');
const { HttpStatusCode } = require('axios');
const { canSendAmendmentsToApimGift } = require('../integrations/apim-gift/can-send-amendments-to-apim-gift');
const { submitFacilityAmendmentsToApimGift } = require('../integrations/apim-gift/submit-facility-amendments-to-apim-gift');
const isGefFacility = require('../rest-mappings/helpers/isGefFacility');
const api = require('../api');
const acbs = require('./acbs.controller');
const { amendIssuedFacility } = require('./amend-issued-facility');
const { createAmendmentTasks, updateAmendmentTasks, getTasksAssignedToUserByGroup } = require('../helpers/create-tasks-amendment.helper');
const { isRiskAnalysisCompleted } = require('../helpers/tasks');
const {
  amendmentEmailEligible,
  sendAutomaticAmendmentEmail,
  sendManualDecisionAmendmentEmail,
  sendManualBankDecisionEmail,
  sendFirstTaskEmail,
  internalAmendmentEmail,
  calculateAcbsUkefExposureValue,
  calculateAcbsUkefExposure,
  addLatestAmendmentValue,
  addLatestAmendmentCoverEndDate,
  addLatestAmendmentFacilityEndDate,
} = require('../helpers/amendment.helpers');
const CONSTANTS = require('../../constants');

/**
 * Checks if a facility amendment has been sent to APIM GIFT.
 *
 * @param {object} amendment - The amendment object.
 * @returns {boolean} True if the facility amendment has been sent to APIM GIFT, false otherwise.
 */
const hasFacilityAmendmentBeenSentToApimGift = (amendment) => amendment?.apimGift?.facilityAmendmentSent === true;

/**
 * Marks a facility amendment as sent to APIM GIFT.
 *
 * @param {object} param0 - The parameters object.
 * @param {string} param0.facilityId - The facility identifier.
 * @param {string} param0.amendmentId - The amendment identifier.
 * @param {object} param0.amendment - The amendment object.
 * @param {import('@ukef/dtfs2-common').AuditDetails} param0.auditDetails - Audit details for update calls.
 */
const markFacilityAmendmentAsSentToApimGift = async ({ facilityId, amendmentId, amendment, auditDetails }) => {
  const payload = {
    apimGift: {
      ...(amendment?.apimGift || {}),
      facilityAmendmentSent: true,
    },
    shouldNotUpdateTimestamp: true,
  };

  await api.updateFacilityAmendment(facilityId, amendmentId, payload, auditDetails);
};

/**
 * Parses cover percentage values into a usable number.
 * - GEF facilities use `coverPercentage` (number).
 * - BSS/EWCS facilities use `coveredPercentage` (number string).
 *
 * @param {unknown} value - Candidate cover percentage value.
 * @returns {number | null} Parsed percentage value, or null when unavailable/invalid.
 */
const parseCoverPercentage = (value) => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === 'string') {
    const parsedValue = Number(value.replaceAll('%', '').trim());

    return Number.isFinite(parsedValue) ? parsedValue : null;
  }

  return null;
};

/**
 * Enriches an amendment with fields required for APIM GIFT mapping.
 *
 * - Normalizes coveredPercentage, falling back to the facility snapshot percentage when needed.
 * - Falls back effectiveDate to bankDecision.effectiveDate when top-level effectiveDate is missing.
 *
 * @param {object} amendment - The amendment object.
 * @param {object} facilitySnapshot - The related facility snapshot object.
 * @returns {object} Amendment object with normalized coveredPercentage and effectiveDate.
 */
const enrichAmendmentForApimGift = (amendment, facilitySnapshot) => {
  const amendmentCoveredPercentage = parseCoverPercentage(amendment?.coveredPercentage);
  const coverPercentageFromFacility = parseCoverPercentage(facilitySnapshot?.coverPercentage ?? facilitySnapshot?.coveredPercentage);
  const effectiveDateFromBankDecision = amendment?.bankDecision?.effectiveDate;

  return {
    ...amendment,
    effectiveDate: amendment?.effectiveDate ?? effectiveDateFromBankDecision,
    coveredPercentage: amendmentCoveredPercentage ?? coverPercentageFromFacility,
  };
};

/**
 * Sends amendment-related notification emails when eligible.
 *
 * @param {string} amendmentId - The amendment identifier.
 * @param {string} facilityId - The facility identifier.
 * @param {import('@ukef/dtfs2-common').AuditDetails} auditDetails - Audit details for update calls.
 * @returns {Promise<void>} Resolves when email checks and sends are complete.
 */
const sendAmendmentEmail = async (amendmentId, facilityId, auditDetails) => {
  try {
    const amendment = await api.getAmendmentById(facilityId, amendmentId);

    // if amendment exists and if automaticApprovalEmail field is present
    if (amendmentEmailEligible(amendment)) {
      const { dealSnapshot } = await api.findOneDeal(amendment.dealId);

      if (dealSnapshot) {
        // gets portal user to ensure latest details
        const user = await api.findPortalUserById(dealSnapshot.maker._id);

        // if automaticApprovalEmail and !automaticApprovalEmailSent (email not sent before)
        if (amendment?.automaticApprovalEmail && !amendment?.automaticApprovalEmailSent) {
          const automaticAmendmentVariables = { user, dealSnapshot, amendment, facilityId, amendmentId };

          // sends email and updates flag if sent
          await sendAutomaticAmendmentEmail(automaticAmendmentVariables, auditDetails);
        }

        if (amendment?.ukefDecision?.managersDecisionEmail && !amendment?.ukefDecision?.managersDecisionEmailSent) {
          // if managers decision email to be sent and not already sent
          const ukefDecisionAmendmentVariables = { user, dealSnapshot, amendment, facilityId, amendmentId };

          await sendManualDecisionAmendmentEmail(ukefDecisionAmendmentVariables, auditDetails);
        }

        if (amendment?.bankDecision?.banksDecisionEmail && !amendment?.bankDecision?.banksDecisionEmailSent) {
          const bankDecisionAmendmentVariables = { user, dealSnapshot, amendment, facilityId, amendmentId };

          await sendManualBankDecisionEmail(bankDecisionAmendmentVariables, auditDetails);
        }

        // if first amendment task email has not already been sent
        if (amendment?.sendFirstTaskEmail && !amendment?.firstTaskEmailSent) {
          const firstTaskVariables = { amendment, dealSnapshot, facilityId, amendmentId };

          await sendFirstTaskEmail(firstTaskVariables, auditDetails);
        }
      }
    }
  } catch (error) {
    console.error('Error sending amendment email %o', error);
  }
};

/**
 * Updates `tfm.lastUpdated` on the related deal after amendment completion.
 *
 * @param {string} amendmentId - The amendment identifier.
 * @param {string} facilityId - The facility identifier.
 * @param {import('@ukef/dtfs2-common').AuditDetails} auditDetails - Audit details for deal update.
 * @returns {Promise<object|null>} Updated deal response, or null when no update is possible.
 */
const updateTFMDealLastUpdated = async (amendmentId, facilityId, auditDetails) => {
  const amendment = await api.getAmendmentById(facilityId, amendmentId);

  if (amendment?.dealId) {
    const { dealId } = amendment;

    const payload = {
      tfm: {
        lastUpdated: new Date().valueOf(),
      },
    };

    try {
      return api.updateDeal({ dealId, dealUpdate: payload, auditDetails });
    } catch (error) {
      console.error('Error updated tfm deal lastUpdated - amendment completed %o', error);

      return null;
    }
  }

  return null;
};

/**
 * Builds and stores computed TFM amendment values on the amendment record.
 *
 * @param {string} amendmentId - The amendment identifier.
 * @param {string} facilityId - The facility identifier.
 * @param {import('@ukef/dtfs2-common').AuditDetails} auditDetails - Audit details for amendment update.
 * @returns {Promise<object|null>} The computed `tfm` object, or null when generation fails.
 */
const createAmendmentTFMObject = async (amendmentId, facilityId, auditDetails) => {
  try {
    // gets latest amendment value and dates
    const latestValueResponse = await api.getLatestCompletedAmendmentValue(facilityId);
    const latestCoverEndDateResponse = await api.getLatestCompletedAmendmentDate(facilityId);
    const facility = await api.findOneFacility(facilityId);

    let tfmToAdd = {};

    // populates array with latest value/exposure and date/tenor values
    tfmToAdd = await addLatestAmendmentValue(tfmToAdd, latestValueResponse, facilityId);
    tfmToAdd = await addLatestAmendmentCoverEndDate(tfmToAdd, latestCoverEndDateResponse, facilityId);

    let latestFacilityEndDateResponse;

    const isFacilityEndDateEnabled = isGefFacility(facility.facilitySnapshot.type);

    if (isFacilityEndDateEnabled) {
      latestFacilityEndDateResponse = await api.getLatestCompletedAmendmentFacilityEndDate(facilityId);
      tfmToAdd = await addLatestAmendmentFacilityEndDate(tfmToAdd, latestFacilityEndDateResponse);
    }

    const payload = {
      tfm: tfmToAdd,
    };

    await api.updateFacilityAmendment(facilityId, amendmentId, payload, auditDetails);
    return tfmToAdd;
  } catch (error) {
    console.error('TFM-API - unable to add TFM object to amendment %o', error);

    return null;
  }
};

/**
 * Gets an amendment by facility ID and amendment ID.
 *
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @returns {Promise<import('express').Response>} HTTP response containing amendment data when found.
 */
const getAmendmentById = async (req, res) => {
  const { facilityId, amendmentId } = req.params;
  const amendment = await api.getAmendmentById(facilityId, amendmentId);

  if (amendment) {
    return res.status(200).send(amendment);
  }

  return res.status(422).send({ data: 'Unable to get the amendment by Id' });
};

/**
 * Get amendment by facility ID, amendment ID, type or status
 * @param {import('express').Request} req - Express request object
 * @param {import('express').Response} res - Express response object
 */
const getAmendmentByFacilityId = async (req, res) => {
  const { facilityId, amendmentIdOrStatus, type } = req.params;

  let amendment;

  switch (amendmentIdOrStatus) {
    case AMENDMENT_QUERY_STATUSES.IN_PROGRESS:
      amendment = (await api.getAmendmentInProgress(facilityId)).data;
      break;
    case AMENDMENT_QUERY_STATUSES.COMPLETED:
      if (type === AMENDMENT_QUERIES.LATEST_COVER_END_DATE) {
        amendment = await api.getLatestCompletedAmendmentDate(facilityId);
      } else if (type === AMENDMENT_QUERIES.LATEST_VALUE) {
        amendment = await api.getLatestCompletedAmendmentValue(facilityId);
      } else if (type === AMENDMENT_QUERIES.LATEST_FACILITY_END_DATE) {
        amendment = await api.getLatestCompletedAmendmentFacilityEndDate(facilityId);
      } else {
        amendment = await api.getCompletedAmendment(facilityId);
      }

      break;
    default:
      if (ObjectId.isValid(amendmentIdOrStatus)) {
        amendment = await api.getAmendmentById(facilityId, amendmentIdOrStatus);
      } else if (!amendmentIdOrStatus && !type) {
        amendment = await api.getAmendmentByFacilityId(facilityId);
      }
  }

  if (amendment) {
    return res.status(200).send(amendment);
  }

  return res.status(422).send({ data: 'Unable to get the amendment by facilityId' });
};

/**
 * Gets amendments for a deal, optionally filtered by query status and type.
 *
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @returns {Promise<import('express').Response>} HTTP response containing amendment data when found.
 */
const getAmendmentsByDealId = async (req, res) => {
  const { dealId, status, type } = req.params;

  let amendment;

  switch (status) {
    case AMENDMENT_QUERY_STATUSES.IN_PROGRESS:
      amendment = await api.getAmendmentInProgressByDealId(dealId);
      break;
    case AMENDMENT_QUERY_STATUSES.COMPLETED:
      if (type === AMENDMENT_QUERIES.LATEST) {
        amendment = await api.getLatestCompletedAmendmentByDealId(dealId);
      } else {
        amendment = await api.getCompletedAmendmentByDealId(dealId);
      }

      break;
    case AMENDMENT_QUERY_STATUSES.APPROVED:
      amendment = await api.getApprovedAmendments(dealId);
      break;
    default:
      if (!status && !type) {
        amendment = await api.getAmendmentsByDealId(dealId);
      }
  }

  if (amendment) {
    return res.status(200).send(amendment);
  }

  return res.status(422).send({ data: 'Unable to get the amendments by deal Id' });
};

/**
 * Get all amendments by status
 * @param {import('express').Request<{ status: string }>} req - Express request object
 * @param {import('express').Response} res - Express response object
 */
const getAllAmendments = async (req, res) => {
  const { status } = req.params;

  let amendment;

  if (status === AMENDMENT_QUERY_STATUSES.IN_PROGRESS) {
    amendment = await api.getAllAmendmentsInProgress();
  }

  if (amendment) {
    return res.status(200).send(amendment);
  }

  return res.status(422).send({ data: 'Unable to fetch amendments' });
};

/**
 * Creates new amendment object and changes status
 * @param {import('express').Request} req - Express request object
 * @param {import('express').Response} res - Express response object
 */
const createFacilityAmendment = async (req, res) => {
  const { facilityId } = req.body;

  const { amendmentId } = await api.createFacilityAmendment(facilityId, generateTfmAuditDetails(req.user._id));

  if (amendmentId) {
    return res.status(200).send({ amendmentId });
  }

  return res.status(422).send({ data: 'Unable to create amendment' });
};

/**
 * Updates a facility amendment with the provided details and sends to ACBS and APIM GIFT if applicable.
 *
 * This function performs the following operations:
 * 1. Extracts the facility ID and amendment ID from the request parameters.
 * 2. Extracts the amendment details from the request body.
 * 3. Calls the API to update the facility amendment with the provided details, including ACBS and APIM GIFT integration if enabled.
 * 4. Sends a response back to the client indicating the success or failure of the operation.
 *
 * @param {object} req - The request object containing the parameters and body.
 * @param {object} req.params - The request parameters.
 * @param {string} req.params.facilityId - The ID of the facility to be amended.
 * @param {string} req.params.amendmentId - The ID of the amendment.
 * @param {object} req.body - The request body containing the amendment details.
 * @param {object} res - The response object used to send a response back to the client.
 * @returns {Promise<void>} - A promise that resolves when the facility amendment has been updated and the response has been sent.
 * @throws {Error} - Sends an error response if any error occurs during the update process.
 */
const updateFacilityAmendment = async (req, res) => {
  const { amendmentId, facilityId } = req.params;

  console.info('TFM facility %s updateFacilityAmendment - amendment %s', facilityId, amendmentId);

  let payload = req.body;

  // set to true if payload contains updateTfmLastUpdated else null
  const tfmLastUpdated = payload.updateTfmLastUpdated;

  /**
   * Only send to APIM/GIFT when the user submits the final check-answers page.
   * All intermediate 'Continue' steps also call updateFacilityAmendment, so using
   * submittedByPim as the discriminator prevents repeated APIM calls during the flow.
   * This flag is also used in the ACBS canSendToAcbs checks.
   */
  const isSubmittedByPim = payload?.submittedByPim === true;

  // default isTaskUpdate to false, set to true if payload contains taskUpdate.updateTask
  let isTaskUpdate = false;

  /** Payload computation */
  try {
    if (amendmentId && facilityId && payload) {
      let amendment = await api.getAmendmentById(facilityId, amendmentId);

      if (payload.createTasks && isSubmittedByPim) {
        const { tfm } = await api.findOneFacility(facilityId);

        payload.tasks = createAmendmentTasks(payload.requireUkefApproval, tfm);

        delete payload.createTasks;
        delete payload.requireUkefApproval;
      }

      if (payload.leadUnderwriter) {
        // Tasks are not present in payload when leadUnderwriter is updated, so it is safe to add `tasks`.
        payload.tasks = await getTasksAssignedToUserByGroup(amendment.tasks, CONSTANTS.TEAMS.UNDERWRITERS.id, payload.leadUnderwriter._id);
      }

      if (payload?.taskUpdate?.updateTask) {
        /**
         * if payload is a task update,
         * then this flag has to be set to true
         * so that ACBS is not called when task is updated only
         */
        isTaskUpdate = true;

        const tasks = await updateAmendmentTasks(facilityId, amendmentId, payload.taskUpdate);
        payload.tasks = tasks;

        /**
         * Only write amendment UKEF decision if not
         * already written by underwriters, otherwise
         * UW's decision will be removed.
         */
        if (!amendment.ukefDecision) {
          payload.ukefDecision = { isReadyForApproval: isRiskAnalysisCompleted(tasks) };
        }

        payload.shouldNotUpdateTimestamp = true;

        delete payload.taskUpdate;
      }

      // delete updateTfmLastUpdated, so it is not part of the amendment object
      if (tfmLastUpdated) {
        delete payload.updateTfmLastUpdated;
      }

      // UKEF exposure
      payload = calculateAcbsUkefExposure(payload);

      const auditDetails = generateTfmAuditDetails(req.user._id);

      // Update Amendment
      const createdAmendment = await api.updateFacilityAmendment(facilityId, amendmentId, payload, auditDetails);

      // sends email if conditions are met
      await sendAmendmentEmail(amendmentId, facilityId, auditDetails);

      // if facility successfully updated and completed, add tfm lastUpdated and tfm object in amendments
      if (createdAmendment && tfmLastUpdated) {
        await updateTFMDealLastUpdated(amendmentId, facilityId, auditDetails);

        await createAmendmentTFMObject(amendmentId, facilityId, auditDetails);
      }

      // Fetch facility object
      const facility = await api.findOneFacility(facilityId);

      const { ukefFacilityId } = facility.facilitySnapshot;

      // Fetch complete amendment object
      amendment = await api.getAmendmentById(facilityId, amendmentId);

      // Fetch deal object from TFM
      const tfmDeal = await api.findOneDeal(amendment.dealId);

      // Construct acceptable deal object
      const deal = {
        dealSnapshot: {
          dealType: tfmDeal.dealSnapshot.dealType,
          submissionType: tfmDeal.dealSnapshot.submissionType,
          submissionDate: tfmDeal.dealSnapshot.submissionDate,
        },
        exporter: {
          companyName: tfmDeal.dealSnapshot.exporter.companyName,
        },
      };

      // Amendment null & property existence check
      if (facility._id && amendment && tfmDeal.tfm) {
        // Amend facility TFM properties
        await amendIssuedFacility(amendment, facility, tfmDeal, generateTfmAuditDetails(req.user._id));

        // Manual amendments must wait until the bank decision is submitted before APIM GIFT receives the effective date
        /**
         * Amendments that require UKEF approval are considered manual amendments.
         * The bank decision must be submitted before sending to APIM GIFT to ensure the effective date is available for the amendment payload.
         */
        const isManualAmendment = Boolean(amendment?.requireUkefApproval);
        const bankDecisionIsSubmitted = Boolean(amendment?.bankDecision?.submitted);

        const couldSendToApimGift =
          isTfmApimGiftIntegrationEnabled() &&
          !isTaskUpdate &&
          isSubmittedByPim &&
          !hasFacilityAmendmentBeenSentToApimGift(amendment) &&
          (!isManualAmendment || bankDecisionIsSubmitted);

        if (couldSendToApimGift) {
          console.info('TFM facility %s updateFacilityAmendment - calling canSendAmendmentsToApimGift', facilityId);

          const amendmentForApimGift = enrichAmendmentForApimGift(amendment, facility.facilitySnapshot);

          const { canSendAmendmentsToApimGift: canSendToApimGift, amendmentPayloads } = canSendAmendmentsToApimGift(amendmentForApimGift);

          if (canSendToApimGift) {
            console.info('TFM facility %s updateFacilityAmendment - calling submitFacilityAmendmentsToApimGift', facilityId);

            const sentToApimGift = await submitFacilityAmendmentsToApimGift({ amendmentPayloads, ukefFacilityId });

            if (!sentToApimGift) {
              console.error('Failed to submit facility %s amendment %s to APIM GIFT', ukefFacilityId, amendmentId);

              throw new Error(`Failed to submit facility ${ukefFacilityId} amendment ${amendmentId} to APIM GIFT`);
            }

            await markFacilityAmendmentAsSentToApimGift({
              facilityId,
              amendmentId,
              amendment,
              auditDetails,
            });
          }
        }

        // Submit to ACBS
        if (canSendToAcbs({ amendment, isTaskUpdate })) {
          // Amendment email notification to PDC
          await internalAmendmentEmail(ukefFacilityId);

          // Amend facility ACBS records
          acbs.amendAcbsFacility(amendment, facility, deal);
        }
      }

      if (createdAmendment) {
        return res.status(200).send(createdAmendment);
      }
    }
  } catch (error) {
    console.error('Unable to update amendment %o', error);

    return res.status(400).send({ data: 'Unable to update amendment' });
  }
  return res.status(422).send({ data: 'Unable to update amendment' });
};

/**
 * Submits an amendment to ACBS when submission pre-conditions are met.
 *
 * This helper function:
 * 1. Loads the related TFM deal for amendment context.
 * 2. Enriches value amendments with UKEF exposure before submission.
 * 3. Verifies ACBS submission eligibility via canSendToAcbs.
 * 4. Sends internal amendment notification email.
 * 5. Invokes ACBS amendment processing.
 *
 * @async
 * @function submitToAcbs
 * @param {import('@ukef/dtfs2-common').FacilityAllTypeAmendmentWithUkefId} amendment - The amendment to submit.
 * @param {import('@ukef/dtfs2-common').TfmFacility} facility - The related TFM facility.
 * @param {string} ukefFacilityId - UKEF facility identifier used for notifications.
 * @returns {Promise<import('@ukef/dtfs2-common').FacilityAllTypeAmendmentWithUkefId>} The amendment that was evaluated/submitted.
 * @throws {Error} Throws when required data retrieval fails (ACBS submission errors are logged by the ACBS controller).
 */
const submitToAcbs = async (amendment, facility, ukefFacilityId) => {
  const { amendmentId } = amendment;

  try {
    console.info('Sending facility amendment %s to ACBS for facility %s', amendmentId, ukefFacilityId);

    // Fetch deal object from deal-tfm
    const tfmDeal = await api.findOneDeal(amendment.dealId);

    const amendmentWithUkefExposure = amendment;

    if (amendment.changeFacilityValue) {
      // Calculate UKEF exposure for ACBS from the amendment value and facility coverPercentage
      amendmentWithUkefExposure.ukefExposure = calculateAcbsUkefExposureValue(amendment.value, facility.facilitySnapshot.coverPercentage);
    }

    if (facility._id && amendmentWithUkefExposure && tfmDeal?.tfm) {
      if (canSendToAcbs({ amendment: amendmentWithUkefExposure })) {
        // Amendment email notification to PDC
        await internalAmendmentEmail(ukefFacilityId);

        // Construct acceptable deal object
        const deal = {
          dealSnapshot: {
            dealType: tfmDeal.dealSnapshot.dealType,
            submissionType: tfmDeal.dealSnapshot.submissionType,
            submissionDate: tfmDeal.dealSnapshot.submissionDate,
          },
          exporter: {
            companyName: tfmDeal.dealSnapshot.exporter.companyName,
          },
        };

        // Amend facility ACBS records
        acbs.amendAcbsFacility(amendmentWithUkefExposure, facility, deal);
      }
    }

    return amendmentWithUkefExposure;
  } catch (error) {
    console.error('Unable to send facility amendment %s to ACBS for facility %s %o', amendmentId, ukefFacilityId, error);

    throw new Error(`Unable to send facility amendment ${amendmentId} to ACBS for facility ${ukefFacilityId}`);
  }
};

/**
 * Sends a facility amendment to ACBS and APIM GIFT for a given facility and amendment ID.
 *
 * This controller function performs the following steps:
 * 1. Retrieves the amendment and facility objects using the provided IDs.
 * 2. Fetches the related deal object.
 * 3. Constructs a minimal deal object required for ACBS interaction.
 * 4. Checks if the amendment can be sent to ACBS.
 * 5. Sends an internal email notification and amends the facility in ACBS and APIM GIFT if eligible.
 * 6. Handles errors and sends appropriate HTTP responses.
 *
 * @async
 * @function sendFacilityAmendment
 * @param {import('express').Request} req - Express request object, expects `amendmentId` and `facilityId` in params.
 * @param {import('express').Response} res - Express response object.
 * @returns {Promise<void>} Sends HTTP response with appropriate status code.
 */
const sendFacilityAmendment = async (req, res) => {
  const { amendmentId, facilityId } = req.params;

  console.info('TFM facility %s sendFacilityAmendment - sending amendment %s to ACBS and/or APIM GIFT', facilityId, amendmentId);

  try {
    if (amendmentId && facilityId) {
      const amendment = await api.getAmendmentById(facilityId, amendmentId);

      if (!amendment) {
        console.error('Unable to send facility amendment %s to ACBS and/or APIM GIFT for facility %s - amendment not found', amendmentId, facilityId);

        return res.status(HttpStatusCode.BadGateway).send({ data: 'Unable to send facility amendment to ACBS and/or APIM GIFT' });
      }

      const facility = await api.findOneFacility(facilityId);

      if (!facility) {
        console.error('Unable to send facility amendment %s to ACBS and/or APIM GIFT for facility %s - facility not found', amendmentId, facilityId);

        return res.status(HttpStatusCode.BadGateway).send({ data: 'Unable to send facility amendment to ACBS and/or APIM GIFT' });
      }

      const ukefFacilityId = facility.facilitySnapshot?.ukefFacilityId;

      if (!ukefFacilityId) {
        console.error('Unable to send facility amendment %s to ACBS and/or APIM GIFT for facility %s - ukefFacilityId not found', amendmentId, facilityId);

        return res.status(HttpStatusCode.BadGateway).send({ data: 'Unable to send facility amendment to ACBS and/or APIM GIFT' });
      }

      const couldSendToApimGift = isTfmApimGiftIntegrationEnabled() && !hasFacilityAmendmentBeenSentToApimGift(amendment);

      if (couldSendToApimGift) {
        console.info('TFM facility %s sendFacilityAmendment - calling canSendAmendmentsToApimGift', facilityId);

        const amendmentForApimGift = enrichAmendmentForApimGift(amendment, facility.facilitySnapshot);

        const { canSendAmendmentsToApimGift: canSendToApimGift, amendmentPayloads } = canSendAmendmentsToApimGift(amendmentForApimGift);

        if (canSendToApimGift) {
          console.info('TFM facility %s sendFacilityAmendment - calling submitFacilityAmendmentsToApimGift', facilityId);

          const sentToApimGift = await submitFacilityAmendmentsToApimGift({ amendmentPayloads, ukefFacilityId });

          if (!sentToApimGift) {
            console.error('Failed to submit facility %s amendment %s to APIM GIFT', ukefFacilityId, amendmentId);

            throw new Error(`Failed to submit facility ${ukefFacilityId} amendment ${amendmentId} to APIM GIFT`);
          }

          const auditDetails = generateTfmAuditDetails(req?.user?._id);

          await markFacilityAmendmentAsSentToApimGift({
            facilityId,
            amendmentId,
            amendment,
            auditDetails,
          });
        }
      }

      await submitToAcbs(amendment, facility, ukefFacilityId);

      return res.status(HttpStatusCode.Ok).send();
    }
  } catch (error) {
    console.error('Unable to send facility amendment %s to ACBS and/or APIM GIFT for facility %s %o', amendmentId, facilityId, error);

    return res.status(HttpStatusCode.BadGateway).send({ data: 'Unable to send facility amendment to ACBS and/or APIM GIFT' });
  }

  return res.status(HttpStatusCode.UnprocessableEntity).send({ data: 'Unable to send facility amendment to ACBS and/or APIM GIFT' });
};

module.exports = {
  createFacilityAmendment,
  updateFacilityAmendment,
  getAmendmentById,
  getAmendmentByFacilityId,
  getAmendmentsByDealId,
  getAllAmendments,
  parseCoverPercentage,
  enrichAmendmentForApimGift,
  submitToAcbs,
  sendAmendmentEmail,
  updateTFMDealLastUpdated,
  createAmendmentTFMObject,
  hasFacilityAmendmentBeenSentToApimGift,
  markFacilityAmendmentAsSentToApimGift,
  sendFacilityAmendment,
};
