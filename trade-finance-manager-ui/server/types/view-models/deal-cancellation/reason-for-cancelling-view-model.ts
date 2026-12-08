import { ErrorSummaryViewModel } from '@tfm-ui/types/view-models/error-summary-view-model';
import { BaseCancellationViewModel } from './base-cancellation-view-model';

export type ReasonForCancellingErrorsViewModel = {
  errorSummary: ErrorSummaryViewModel[];
  reasonForCancellingErrorMessage?: string;
};

export type ReasonForCancellingViewModel = BaseCancellationViewModel & {
  dealAction: string;
  pageTitle: string;
  reasonHeading: string;
  errors?: ReasonForCancellingErrorsViewModel;
  reasonForCancelling?: string;
};
