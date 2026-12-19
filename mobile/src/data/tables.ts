export type Table = {
  id: string;
  number: number;
  area: 'Non-AC' | 'AC';
  capacity: number;
};

export const tables: Table[] = [
  // Non-AC tables
  { id: 't1', number: 1, area: 'Non-AC', capacity: 4 },
  { id: 't2', number: 2, area: 'Non-AC', capacity: 4 },
  { id: 't3', number: 3, area: 'Non-AC', capacity: 6 },
  { id: 't4', number: 4, area: 'Non-AC', capacity: 6 },
  // AC tables
  { id: 't5', number: 5, area: 'AC', capacity: 4 },
  { id: 't6', number: 6, area: 'AC', capacity: 4 },
  { id: 't7', number: 7, area: 'AC', capacity: 4 },
  { id: 't8', number: 8, area: 'AC', capacity: 6 },
  { id: 't9', number: 9, area: 'AC', capacity: 6 },
  { id: 't10', number: 10, area: 'AC', capacity: 8 },
];
