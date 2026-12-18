import { BaseViewModel } from '@tfm-ui/types/view-models/base-view-model';

export type CancelCancellationViewModel = BaseViewModel & {
  dealAction: string;
  pageTitle: string;
  ukefDealId: string;
  previousPage: string;
};
