// Het dagrapport: wat er tijdens de doorrekening van een dag is gebeurd.
// Gewone data; de interface maakt er tekst van (later ook de dagkrant).

import type { Action } from './actions';
import type { SpendingId, TaxId } from './types';

export type RejectionReason = 'unknownCountry' | 'outOfRange';

export type ReportEvent =
  | { type: 'taxChanged'; countryId: string; tax: TaxId; from: number; to: number }
  | {
      type: 'spendingChanged';
      countryId: string;
      category: SpendingId;
      from: number;
      to: number;
    }
  | { type: 'actionRejected'; action: Action; reason: RejectionReason };

export interface DayReport {
  /** De dag die is doorgerekend. */
  day: number;
  events: ReportEvent[];
}
