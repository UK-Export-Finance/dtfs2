import { TfmDealCancellation } from '@ukef/dtfs2-common';
import { BaseViewModel } from '@tfm-ui/types/view-models/base-view-model';

export type CheckDetailsViewModel = BaseViewModel & {
  dealAction: string;
  pageTitle: string;
  reasonHeading: string;
  warningText: string;
  previousPage: string;
  isDealMIA: boolean;
  ukefDealId: string;
  dealId: string;
  cancellation: Partial<TfmDealCancellation>;
};
