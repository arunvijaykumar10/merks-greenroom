// Admin invite constants
export const MAX_ADMIN_INVITES = 9;

// Bank constants
export const BANK_LIST = [
  { name: 'City National Bank', routing_number_ach: '026013958', routing_number_wire: '026013958' },
  { name: 'Customers Bank', routing_number_ach: '031302971', routing_number_wire: '031302971' },
  { name: 'Flagstar Bank, NA', routing_number_ach: '026013576', routing_number_wire: '026013576' },
  { name: 'Bank of America', routing_number_ach: '021000322', routing_number_wire: '026009593' },
  { name: 'Capital One, N.A.', routing_number_ach: '051405515', routing_number_wire: '051405515' },
  { name: 'Citibank, N.A.', routing_number_ach: '021000089', routing_number_wire: '021000089' },
  { name: 'Citizens Bank', routing_number_ach: '021313103', routing_number_wire: '021313103' },
  {
    name: 'HSBC Bank USA, N.A.',
    routing_number_ach: '022000020',
    routing_number_wire: '021001088',
  },
  {
    name: 'JPMorgan Chase (Downstate)',
    routing_number_ach: '021000021',
    routing_number_wire: '021000021',
  },
  {
    name: 'JPMorgan Chase (Upstate)',
    routing_number_ach: '022300173',
    routing_number_wire: '021000021',
  },
  { name: 'KeyBank', routing_number_ach: '021300077', routing_number_wire: '041001039' },
  { name: 'M&T Bank', routing_number_ach: '022000046', routing_number_wire: '022000046' },
  { name: 'Santander Bank', routing_number_ach: '231372691', routing_number_wire: '231372691' },
  {
    name: 'Wells Fargo Bank, N.A.',
    routing_number_ach: '545454545',
    routing_number_wire: '545454545',
  },
];

// Union constants
export const UNION_OPTIONS = [
  { label: 'Non-Union', value: 'non-union' },
  { label: 'Union', value: 'union' },
];

export const UNIONS = [
  { label: "Actor's Equity Association", value: "Actor's Equity Association" },
];

export const AGREEMENT_OPTIONS = [
  { label: 'Equity/League Production Contract', value: 'equity_or_league_production_contract' },
  { label: 'Off-Broadway Agreement', value: 'off_broadway_agreement' },
  { label: 'Development Agreement (Work Session)', value: 'development_agreement' },
  { label: '29 Hour Reading', value: '29_hour_reading' },
];

export const MUSICAL_OR_DRAMATIC_OPTIONS = [
  { label: 'Musical', value: 'musical' },
  { label: 'Dramatic', value: 'dramatic' },
];

export const TIER_OPTIONS = [
  { label: 'Tier 1', value: 'Tier 1' },
  { label: 'Tier 2', value: 'Tier 2' },
  { label: 'Tier 3', value: 'Tier 3' },
];
