// Namen en omschrijvingen van de bevolkingsgroepen, zoals de speler ze ziet.

import type { GroupId } from '../sim/types';

export interface GroupInfo {
  name: string;
  incomeSource: string;
}

export const GROUP_INFO: Record<GroupId, GroupInfo> = {
  poor: { name: 'Armen', incomeSource: 'uitkering' },
  middle: { name: 'Middenklasse', incomeSource: 'loon' },
  entrepreneurs: { name: 'Ondernemers', incomeSource: 'winst' },
  elderly: { name: 'Ouderen', incomeSource: 'pensioen' },
  students: { name: 'Studenten', incomeSource: 'studiefinanciering' },
};
