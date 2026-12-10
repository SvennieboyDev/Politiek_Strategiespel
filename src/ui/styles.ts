// Gedeelde, eenvoudige stijlen voor de tabellen.

import type { CSSProperties } from 'react';

export const cell: CSSProperties = { padding: '4px 10px', textAlign: 'right' };
export const left: CSSProperties = { ...cell, textAlign: 'left' };
export const table: CSSProperties = { borderCollapse: 'collapse' };
