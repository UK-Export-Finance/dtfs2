const { UNITED_KINGDOM, sanitiseErrorForLogging } = require('@ukef/dtfs2-common');
const api = require('../../services/api');
const { validationErrorHandler } = require('../../utils/helpers');

/**
 * Controller to render the Companies House page.
 *
 * @async
 * @function companiesHouse
 * @param {import('express').Request} req - The Express request object.
 * @param {import('express').Response} res - The Express response object.
 * @returns {Promise<void>} Renders a view based on the result of the API call.
 */
const companiesHouse = async (req, res) => {
  const { params, query, session } = req;
  const { dealId } = params;
  const { status } = query;
  const { userToken } = session;

  try {
    const { exporter } = await api.getApplication({ dealId, userToken });
    const { companiesHouseRegistrationNumber } = exporter;

    return res.render('partials/companies-house.njk', {
      regNumber: companiesHouseRegistrationNumber,
      dealId,
      status,
    });
  } catch (error) {
    console.error('GEF-UI - Error getting companies house page %o', error);
    return res.render('partials/problem-with-service.njk');
  }
};

/**
 * Validates companies house page input and updates the application with the retrieved company details.
 *
 * @async
 * @function validateCompaniesHouse
 * @param {import('express').Request} req - Express request object containing params, body, query, and session.
 * @param {import('express').Response} res - Express response object used to render views or redirect.
 * @returns {Promise<void>} Renders a view or redirects the user based on validation outcome.
 */
const validateCompaniesHouse = async (req, res) => {
  try {
    const { params, body, query, session } = req;
    const { regNumber: registrationNumber } = body;
    const { dealId } = params;
    const { status } = query;
    const { user, userToken } = session;
    const { _id: editorId } = user;

    const { company: companiesHouseDetails, errRef, errMsg } = await api.getCompanyByRegistrationNumber({ registrationNumber, userToken });

    if (!companiesHouseDetails) {
      return res.render('partials/companies-house.njk', {
        errors: validationErrorHandler([{ errRef, errMsg }]),
        regNumber: registrationNumber,
        dealId,
        status,
      });
    }

    const { exporter } = await api.getApplication({ dealId, userToken });

    // no errors so we can safely update the application.
    /**
     * added smeType, probabilityOfDefault, isFinanceIncreasing as blank strings
     * enables to be added to database so shows on application-details page if not exited without saving
     */

    companiesHouseDetails.selectedIndustry = companiesHouseDetails.industries?.length === 1 ? companiesHouseDetails.industries[0] : null;

    if (!companiesHouseDetails?.registeredAddress?.country) {
      companiesHouseDetails.registeredAddress = {
        ...companiesHouseDetails.registeredAddress,
        country: UNITED_KINGDOM,
      };
    }

    const applicationExporterUpdate = {
      exporter: {
        ...exporter,
        ...companiesHouseDetails,
        correspondenceAddress: null,
        smeType: '',
        probabilityOfDefault: '',
        isFinanceIncreasing: null,
      },
      editorId,
    };

    await api.updateApplication({ dealId, application: applicationExporterUpdate, userToken });

    if (status === 'change') {
      return res.redirect(`/gef/application-details/${dealId}`);
    }

    return res.redirect('exporters-address');
  } catch (error) {
    console.error('GEF-UI - Error validating companies house page %o', sanitiseErrorForLogging(error));
    return res.render('partials/problem-with-service.njk');
  }
};

module.exports = {
  companiesHouse,
  validateCompaniesHouse,
};
