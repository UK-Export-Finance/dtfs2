const { getUnixTime } = require('date-fns');
const { ACTIVITY_TYPES, FLASH_TYPES, REGEX } = require('@ukef/dtfs2-common');
const api = require('../../../api');
const { generateValidationErrors } = require('../../../helpers/validation');
const { getAmendmentsInProgressSubmittedFromPim } = require('../../helpers/amendments.helper');
const CONSTANTS = require('../../../constants');
const { mapActivities } = require('./helpers/map-activities');
const { getDealSuccessBannerMessage } = require('../../helpers/get-success-banner-message.helper');

const { DEAL } = CONSTANTS;

const MAX_COMMENT_LENGTH = 1000;

/**
 * Controller to get the activity page
 * @async
 * @function getActivity
 * @param {import('express').Request} req - The Express request object.
 * @param {import('express').Response} res - The Express response object.
 * @returns {Promise<void>} Renders the activity page
 */
const getActivity = async (req, res) => {
  const dealId = req.params._id;

  const { user, userToken } = req.session;

  // default to all activity
  const activityFilters = {
    filterType: CONSTANTS.ACTIVITIES.ACTIVITY_FILTERS.ALL,
  };
  const blankObj = {};

  const deal = await api.getDeal(dealId, userToken, blankObj, activityFilters);
  const { data: amendments } = await api.getAmendmentsByDealId(dealId, userToken);

  if (!deal) {
    return res.redirect('/not-found');
  }

  const amendmentsInProgressSubmittedFromPim = getAmendmentsInProgressSubmittedFromPim({ amendments, deal });
  const hasAmendmentInProgressSubmittedFromPim = amendmentsInProgressSubmittedFromPim.length > 0;

  if (hasAmendmentInProgressSubmittedFromPim) {
    deal.tfm.stage = DEAL.DEAL_STAGE.AMENDMENT_IN_PROGRESS;
  }

  const activities = mapActivities(deal.tfm.activities);

  const { dealSnapshot } = deal;

  const successMessage = await getDealSuccessBannerMessage({
    dealSnapshot,
    userToken,
    flashedSuccessMessage: req.flash(FLASH_TYPES.SUCCESS_MESSAGE)[0],
  });

  return res.render('case/activity/activity.njk', {
    activePrimaryNavigation: 'manage work',
    activeSubNavigation: 'activity',
    successMessage,
    deal: deal.dealSnapshot,
    tfm: deal.tfm,
    dealId,
    user,
    selectedActivityFilter: CONSTANTS.ACTIVITIES.ACTIVITY_FILTERS.ALL,
    activities,
    hasAmendmentInProgressSubmittedFromPim,
    amendmentsInProgressSubmittedFromPim,
  });
};

/**
 * Controller to apply filters on the activity page
 * @async
 * @function filterActivities
 * @param {import('express').Request} req - The Express request object.
 * @param {import('express').Response} res - The Express response object.
 * @returns {Promise<void>} Renders the activity page
 */
const filterActivities = async (req, res) => {
  const dealId = req.params._id;

  const { filterType } = req.body;

  const { user, userToken } = req.session;

  const activityFilters = {
    filterType,
  };
  const blankObj = {};
  const deal = await api.getDeal(dealId, userToken, blankObj, activityFilters);
  const { data: amendments } = await api.getAmendmentsByDealId(dealId, userToken);

  if (!deal) {
    return res.redirect('/not-found');
  }

  const amendmentsInProgressSubmittedFromPim = getAmendmentsInProgressSubmittedFromPim({ amendments, deal });
  const hasAmendmentInProgressSubmittedFromPim = amendmentsInProgressSubmittedFromPim.length > 0;

  if (hasAmendmentInProgressSubmittedFromPim) {
    deal.tfm.stage = DEAL.DEAL_STAGE.AMENDMENT_IN_PROGRESS;
  }

  const activities = mapActivities(deal.tfm.activities);

  const { dealSnapshot } = deal;

  const successMessage = await getDealSuccessBannerMessage({
    dealSnapshot,
    userToken,
    flashedSuccessMessage: req.flash(FLASH_TYPES.SUCCESS_MESSAGE)[0],
  });

  return res.render('case/activity/activity.njk', {
    activePrimaryNavigation: 'manage work',
    activeSubNavigation: 'activity',
    successMessage,
    deal: deal.dealSnapshot,
    tfm: deal.tfm,
    dealId,
    user,
    selectedActivityFilter: filterType,
    activities,
    hasAmendmentInProgressSubmittedFromPim,
    amendmentsInProgressSubmittedFromPim,
  });
};

/**
 * Controller to get activity comment page
 * @async
 * @function getCommentBox
 * @param {import('express').Request} req - The Express request object.
 * @param {import('express').Response} res - The Express response object.
 * @returns {Promise<void>} Renders the activity comment page
 */
const getCommentBox = async (req, res) => {
  const dealId = req.params._id;
  const { user, userToken } = req.session;
  const deal = await api.getDeal(dealId, userToken);

  if (!deal) {
    return res.redirect('/not-found');
  }

  return res.render('case/activity/activity-comment.njk', {
    dealId,
    user,
    maxCommentLength: MAX_COMMENT_LENGTH,
  });
};

/**
 * Controller to post activity comment
 * @async
 * @function postComment
 * @param {import('express').Request} req - The Express request object.
 * @param {import('express').Response} res - The Express response object.
 * @returns {Promise<void>} Redirects to the next page
 */
const postComment = async (req, res) => {
  const { params, session, body } = req;
  const dealId = params._id;
  const { user, userToken } = session;
  const { comment } = body;

  try {
    // Converts Windows-style line endings (\r\n) to Unix-style (\n)
    // This is necessary because MAX_COMMENT_LENGTH counts \n as 1 character
    const normalizedComment = comment ? comment.replace(REGEX.CRLF_TO_LF, '\n') : '';

    if (normalizedComment.length > MAX_COMMENT_LENGTH) {
      const errorsCount = 0;
      let validationErrors = {};

      validationErrors = generateValidationErrors('comment', `Comments must be ${MAX_COMMENT_LENGTH} characters or fewer`, errorsCount, validationErrors);

      return res.render('case/activity/activity-comment.njk', {
        dealId,
        user,
        maxCommentLength: MAX_COMMENT_LENGTH,
        validationErrors,
        comment,
      });
    }

    if (normalizedComment.length > 0) {
      const shortUser = {
        firstName: user.firstName,
        lastName: user.lastName,
        _id: user._id,
      };
      const commentObj = {
        type: ACTIVITY_TYPES.COMMENT,
        timestamp: getUnixTime(new Date()),
        author: shortUser,
        text: normalizedComment,
        label: CONSTANTS.ACTIVITIES.ACTIVITY_LABEL.COMMENT,
      };
      await api.createActivity(dealId, commentObj, userToken);
    }
  } catch (error) {
    console.error('Post comment error %o', error);
  }

  return res.redirect(`/case/${dealId}/activity`);
};

module.exports = {
  getActivity,
  filterActivities,
  getCommentBox,
  postComment,
};
