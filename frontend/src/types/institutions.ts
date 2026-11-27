export type InstitutionType = 'Primary school' | 'Secondary school' | 'Health centre' | 'Hospital' | 'Seminary' | 'Vocational institute';

export interface Institution {
  id: string;
  name: string;
  type: InstitutionType;
  parishId: string;
  head: string;
  /** Students for schools, beds for health units. */
  capacity: number;
  phone: string;
  founded: number;
}
