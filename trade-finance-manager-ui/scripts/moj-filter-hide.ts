// Required as the MOJ component expects elements with jQuery functions (e.g., `addClass` and `removeClass`).
// document.querySelector returns a standard DOM Element without these methods, so we use jQuery to provide them.
// See: https://api.jquery.com/removeClass/ and https://developer.mozilla.org/en-US/docs/Web/API/Element
import jQuery from 'jquery';

type FilterToggleButtonOptions = {
  bigModeMediaQuery: string;
  startHidden: boolean;
  toggleButton: {
    container: ReturnType<typeof jQuery>;
    showText: string;
    hideText: string;
    classes: string;
  };
  filter: {
    container: ReturnType<typeof jQuery>;
  };
};

type MojFrontend = {
  FilterToggleButton: new (options: FilterToggleButtonOptions) => object;
};

const isMojFrontend = (value: unknown): value is MojFrontend =>
  typeof value === 'object' && value !== null && 'FilterToggleButton' in value && typeof value.FilterToggleButton === 'function';

const getMojFrontend = (): MojFrontend => {
  const mojFrontend: unknown = Object.getOwnPropertyDescriptor(window, 'MOJFrontend')?.value;

  if (!isMojFrontend(mojFrontend)) {
    throw new Error('MOJFrontend.FilterToggleButton is unavailable');
  }

  return mojFrontend;
};

type FilterVisibility = 'SHOWN' | 'HIDDEN';

const filterSelector = '.moj-filter-layout__filter';
const toggleButtonContainerSelector = '.moj-action-bar__filter';

const toggleButtonContainer = document.querySelector(toggleButtonContainerSelector)!;
const toggleButtonContainerDataAttributes = (toggleButtonContainer as HTMLElement).dataset;
const FILTER_VISIBILITY_SESSION_KEY = `${toggleButtonContainerDataAttributes.filteredTableId}-filters-visibility-state`;

/**
 * Sets the visibility state of the filter in session storage.
 * @param visibility - The visibility state to set.
 */
const setFilterVisibility = (visibility: FilterVisibility) => {
  sessionStorage.setItem(FILTER_VISIBILITY_SESSION_KEY, visibility);
};

/**
 * Retrieves the cached filter visibility status from session storage and sets it.
 * If a cached status exists, it updates the filter visibility accordingly.
 * @returns True if the filter should start hidden, false otherwise.
 */
const initialiseFilterVisibility = (): boolean => {
  const cachedVisibilityStatus = sessionStorage.getItem(FILTER_VISIBILITY_SESSION_KEY) as FilterVisibility | null;

  if (cachedVisibilityStatus) {
    setFilterVisibility(cachedVisibilityStatus);
  }

  return cachedVisibilityStatus === 'HIDDEN';
};

/**
 * Initialises the MOJFrontend FilterToggleButton with specified configuration.
 * This function sets up the filter panel toggle functionality for the UI.
 */
const initialiseFilterToggleButton = (): void => {
  const startHidden = initialiseFilterVisibility();

  new (getMojFrontend().FilterToggleButton)({
    bigModeMediaQuery: '(min-width: 48.063em)',
    startHidden,
    toggleButton: {
      container: jQuery(toggleButtonContainerSelector),
      showText: 'Show filters',
      hideText: 'Hide filters',
      classes: 'govuk-button--secondary',
    },
    filter: {
      container: jQuery(filterSelector),
    },
  });
};

/**
 * Toggles the filter visibility and updates the session storage.
 */
const toggleFilterVisibility = () => {
  const currentStatus = sessionStorage.getItem(FILTER_VISIBILITY_SESSION_KEY) as FilterVisibility;

  setFilterVisibility(currentStatus === 'HIDDEN' ? 'SHOWN' : 'HIDDEN');
};

/**
 * Sets up the event listener for the filter toggle button.
 * This function finds the toggle button and attaches a click event listener
 * that triggers the filter visibility toggle.
 */
const setupFilterToggleButtonListener = (): void => {
  const toggleButton = document.querySelector(`${toggleButtonContainerSelector} > button`) as HTMLButtonElement;

  // Add click event listener to toggle button
  toggleButton.addEventListener('click', toggleFilterVisibility);
};

initialiseFilterToggleButton();

setupFilterToggleButtonListener();
