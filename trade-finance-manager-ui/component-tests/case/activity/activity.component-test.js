const { pageRenderer } = require('../../pageRenderer');

const page = '../templates/case/activity/activity.njk';
const render = pageRenderer(page);

describe(page, () => {
  let wrapper;

  const params = {
    deal: {
      submissionType: 'Automatic Inclusion Notice',
    },
    user: {
      timezone: 'Europe/London',
      teams: [],
    },
  };

  beforeEach(() => {
    wrapper = render(params);
  });

  it('should render heading', () => {
    wrapper.expectText('[data-cy="activity-heading"]').toRead('Activity and comments');
  });

  it('should render add a comment button', () => {
    wrapper.expectElement('[data-cy="add-comment-button"]').toExist();
  });

  it('should render activity filter radios', () => {
    wrapper.expectElement('[data-cy="activity-comment-radio-button-all-activities"]').toExist();
    wrapper.expectElement('[data-cy="activity-comment-radio-button-comments-only"]').toExist();
  });

  it('should render timeline', () => {
    wrapper.expectElement('[data-cy="activities-timeline"]').toExist();
  });

  it('should render an abandonment activity with an abandoned deal stage and details', () => {
    // Arrange
    const activities = [
      {
        type: 'ABANDONMENT',
        label: { text: 'Deal abandoned' },
        datetime: { timestamp: new Date(), type: 'datetime' },
        byline: { text: 'Ronald Stevenson' },
        bankRequestDate: new Date(2026, 11, 1, 12).valueOf(),
        reason: '',
      },
    ];

    // Act
    const abandonmentWrapper = render({ ...params, activities });

    // Assert
    abandonmentWrapper.expectText('[data-cy="activities-timeline"]').toContain('Deal abandoned');
    abandonmentWrapper.expectText('[data-cy="deal-stage"]').toContain('Abandoned');
    abandonmentWrapper.expectElement('[data-cy="cancelled-tag"]').hasClass('govuk-tag--yellow');
    abandonmentWrapper.expectText('[data-cy="bank-request-date"]').toRead('Bank request date: 1 December 2026');
    abandonmentWrapper.expectText('[data-cy="date-effective-from"]').toRead('Date effective from: -');
  });
});
