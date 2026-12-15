describe('UKEF exposure', () => {
  it('calculates exposure when the facility value contains commas', () => {
    // Arrange
    document.body.innerHTML = `
      <input id="facilityValue" value="1,234,567.88">
      <input id="coveredPercentage" value="50">
      <input id="ukefExposure">
    `;

    jest.isolateModules(() => {
      require('./ukef-exposure');
    });

    // Act
    document.getElementById('facilityValue').dispatchEvent(new Event('blur'));

    // Assert
    expect(document.getElementById('ukefExposure').value).toBe('617,283.94');
  });
});
