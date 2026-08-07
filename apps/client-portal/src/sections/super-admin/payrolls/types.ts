export type TabValue = 'all' | 'pending' | 'approved' | 'partially_paid' | 'completed';

export interface TabConfig {
  label: string;
  value: TabValue;
  icon: string;
  color: 'default' | 'warning' | 'info' | 'success';
}
