import { DEAL_SUBMISSION_TYPE, DEAL_TYPE, PORTAL_ACTIVITY_LABEL, UKEF, now, getLongDateFormat } from '@ukef/dtfs2-common';
import { generateSystemAuditDetails } from '@ukef/dtfs2-common/change-stream';
import { ObjectId } from 'mongodb';
import { getUnixTime } from 'date-fns';
import { PortalDealService } from './deal.service';
import { PortalActivityRepo } from '../../repositories/portal/portal-activity.repo';

const addPortalActivityMock = jest.fn();

const dealId = new ObjectId();
const effectiveFrom = now();
const author = {
  firstName: 'First name',
  lastName: 'Last name',
  _id: '1',
};
const auditDetails = generateSystemAuditDetails();
const expectedActivity = {
  label: PORTAL_ACTIVITY_LABEL.DEAL_CANCELLED,
  text: `Date effective from: ${getLongDateFormat(effectiveFrom)}`,
  timestamp: getUnixTime(now()),
  author: {
    _id: author._id,
    firstName: UKEF.ACRONYM,
  },
};
const expectedAbandonmentActivity = {
  ...expectedActivity,
  label: PORTAL_ACTIVITY_LABEL.DEAL_ABANDONED,
  text: 'Date effective from: -',
};

describe('addGefDealCancelledActivity', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe.each([
    { dealType: DEAL_TYPE.GEF, submissionType: DEAL_SUBMISSION_TYPE.AIN, effectiveFrom, expectedActivity },
    { dealType: DEAL_TYPE.GEF, submissionType: DEAL_SUBMISSION_TYPE.MIN, effectiveFrom, expectedActivity },
    { dealType: DEAL_TYPE.GEF, submissionType: DEAL_SUBMISSION_TYPE.MIA, effectiveFrom: undefined, expectedActivity: expectedAbandonmentActivity },
    { dealType: DEAL_TYPE.BSS_EWCS, submissionType: DEAL_SUBMISSION_TYPE.AIN, effectiveFrom, expectedActivity: undefined },
    { dealType: DEAL_TYPE.BSS_EWCS, submissionType: DEAL_SUBMISSION_TYPE.MIN, effectiveFrom, expectedActivity: undefined },
    { dealType: DEAL_TYPE.BSS_EWCS, submissionType: DEAL_SUBMISSION_TYPE.MIA, effectiveFrom: undefined, expectedActivity: undefined },
  ])('when deal type is $dealType and submission type is $submissionType', ({ dealType, submissionType, effectiveFrom, expectedActivity }) => {
    beforeEach(() => {
      jest.spyOn(PortalActivityRepo, 'addPortalActivity').mockImplementation(addPortalActivityMock);
    });

    it('should add the expected Portal activity', async () => {
      // Act
      await PortalDealService.addGefDealCancelledActivity({
        dealId,
        dealType,
        submissionType,
        author,
        auditDetails,
        effectiveFrom,
      });

      // Assert
      expect(addPortalActivityMock).toHaveBeenCalledTimes(expectedActivity ? 1 : 0);

      if (expectedActivity) {
        expect(addPortalActivityMock).toHaveBeenCalledWith(dealId, expectedActivity, auditDetails);
      }
    });
  });
});
