/*
Filenames for the documentation upload  shouldn’t include special characters as this breaks the sharepoint/estore,
valid characters listed below:

1. alphabetic characters A through Z
2. numeric characters 0 through 9

see
https://ukef-dtfs.atlassian.net/browse/DTFS2-509
*/

const { REGEX } = require('@ukef/dtfs2-common');

const formatFilenameForSharepoint = (filenameWithExtension) => {
  const [extension] = filenameWithExtension.match(REGEX.FILENAME_EXTENSION_SEGMENTS).reverse();
  const filenameWithoutExtension = filenameWithExtension.replace(REGEX.FILENAME_EXTENSION_SUFFIX, '');
  const sanitisedFilename = filenameWithoutExtension.replace(REGEX.NON_ALPHANUMERIC, '_');

  return `${sanitisedFilename}${extension}`;
};

module.exports = formatFilenameForSharepoint;
