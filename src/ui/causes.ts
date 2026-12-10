// Tekst bij een oorzaak van een economische verandering.

import { LAWS } from '../data/laws';
import { SPENDING_INFO, TAX_INFO } from '../data/policyLabels';
import type { Cause, SatisfactionCause } from '../sim/report';

export type CauseContext = 'growth' | 'unemployment' | 'inflation';

export function causeLabel(cause: Cause, context: CauseContext): string {
  const up = cause.value > 0;
  switch (cause.kind) {
    case 'trend':
      return 'Normale groei';
    case 'tax':
      return `${TAX_INFO[cause.tax].name} ${up ? 'lager' : 'hoger'} dan normaal`;
    case 'spending':
      return `${SPENDING_INFO[cause.category].name}: ${
        // Voor de meeste posten is "meer" goed voor groei; bij uitkeringen andersom.
        (cause.category === 'benefits') !== up ? 'meer' : 'minder'
      } dan normaal`;
    case 'debt':
      return 'Hoge staatsschuld';
    case 'growthGap':
      return context === 'inflation'
        ? `Economie ${up ? 'oververhit' : 'koelt af'}`
        : `Groei ${up ? 'onder' : 'boven'} de trend`;
    case 'reversion':
      return context === 'inflation' ? 'Terug richting het ECB-doel van 2%' : 'Terug naar het normale niveau';
    case 'vatChange':
      return `Btw-${up ? 'verhoging' : 'verlaging'}`;
    case 'exciseChange':
      return `Accijns${up ? 'verhoging' : 'verlaging'}`;
    case 'unrest':
      return 'Onrust';
    case 'strike':
      return 'Staking';
    case 'projects':
      return 'Projecten';
    case 'law':
      return LAWS[cause.law].name;
    case 'sanctions':
      return 'Sancties';
  }
}

/** Tekst bij een wens die de tevredenheid beïnvloedt, op basis van de afwijking. */
export function satisfactionCauseLabel(cause: SatisfactionCause): string {
  const up = cause.deviation > 0;
  const f = cause.factor;
  switch (f.kind) {
    case 'tax':
      return `${TAX_INFO[f.tax].name} ${up ? 'hoger' : 'lager'}`;
    case 'spending':
      return `${up ? 'Meer' : 'Minder'} ${SPENDING_INFO[f.category].name.toLowerCase()}`;
    case 'inflation':
      return `Inflatie ${up ? 'boven' : 'onder'} 2%`;
    case 'unemployment':
      return `Werkloosheid ${up ? 'hoger' : 'lager'} dan normaal`;
    case 'growth':
      return `Groei ${up ? 'boven' : 'onder'} de trend`;
    case 'law':
      return LAWS[f.law].name;
  }
}
