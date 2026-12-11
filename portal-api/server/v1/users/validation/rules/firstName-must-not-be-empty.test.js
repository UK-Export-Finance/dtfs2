const firstNameMustNotBeEmpty = require('./firstName-must-not-be-empty');

describe('firstNameMustNotBeEmpty', () => {
  const firstNameMustNotBeEmptyError = [
    {
      firstName: {
        order: '1',
        text: 'First name is required',
      },
    },
  ];

  const inputs = ['', ' ', [], {}];

  describe('firstName validation', () => {
    test.each(inputs)('should return an error when first name is an %s', (input) => {
      const errors = firstNameMustNotBeEmpty(undefined, input);
      expect(errors).toStrictEqual(firstNameMustNotBeEmptyError);
    });
  });

  describe('when a first name is provided', () => {
    it('should not return an error', () => {
      const firstNameChange = { firstName: 'John' };
      const errors = firstNameMustNotBeEmpty(undefined, firstNameChange);
      expect(errors).toStrictEqual([]);
    });
  });
});
