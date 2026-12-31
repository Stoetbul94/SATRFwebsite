export type RuleDiscipline =
  | '50m-rifle-3p'
  | '50m-rifle-prone'
  | 'rifle-general'
  | 'general-technical';

export type RuleTopic =
  | 'timing'
  | 'preparation'
  | 'sighting'
  | 'positions'
  | 'clothing'
  | 'rifle'
  | 'equipment-control'
  | 'finals'
  | 'commands'
  | 'scoring'
  | 'penalties'
  | 'malfunctions'
  | 'targets'
  | 'range'
  | 'safety'
  | 'protests';

export const TOPIC_SHORTCUTS: { id: RuleTopic; label: string }[] = [
  { id: 'timing', label: 'Competition Timing' },
  { id: 'preparation', label: 'Sighting & Preparation' },
  { id: 'sighting', label: 'Sighting' },
  { id: 'positions', label: 'Positions' },
  { id: 'clothing', label: 'Clothing' },
  { id: 'rifle', label: 'Rifle Equipment' },
  { id: 'equipment-control', label: 'Equipment Control' },
  { id: 'finals', label: 'Finals' },
  { id: 'commands', label: 'Range Commands' },
  { id: 'scoring', label: 'Scoring' },
  { id: 'penalties', label: 'Penalties' },
  { id: 'malfunctions', label: 'Malfunctions' },
  { id: 'targets', label: 'Targets & Range' },
  { id: 'protests', label: 'Protests & Appeals' },
  { id: 'safety', label: 'Safety' },
];

export const EXAMPLE_QUERIES = [
  '3P timing',
  'prone sighters',
  'shooting jacket',
  'rifle weight',
  'position change',
  'finals',
];

/** Aliases mapped to ISSF terminology present in the current rulebook. */
export const RULE_ALIASES: Record<string, string[]> = {
  '3p': ['3 position', '3-position', 'three position', 'rifle 3 positions', '50m rifle 3 positions', '50 m rifle 3 positions'],
  '3 p': ['3-position', 'three position'],
  'three position': ['3-position', '50m rifle 3 positions'],
  prone: ['50m prone', '50 m prone', 'rifle prone', 'prone position'],
  sighters: ['sighting shots', 'sighting', 'sighting series'],
  sighter: ['sighting shots', 'sighting'],
  prep: ['preparation time', 'preparation and sighting'],
  jacket: ['shooting jacket', 'clothing'],
  pants: ['trousers', 'shooting trousers'],
  trousers: ['shooting trousers'],
  boots: ['shoes', 'shooting shoes'],
  shoes: ['shooting shoes'],
  glove: ['shooting glove'],
  buttplate: ['butt plate'],
  'butt plate': ['buttplate'],
  iris: ['rear sight', 'aperture'],
  'rifle weight': ['maximum weight', 'rifle specification table', 'weights'],
};
