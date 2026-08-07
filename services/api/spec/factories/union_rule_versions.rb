FactoryBot.define do
  factory :union_rule_version do
    association :union_association, factory: :union
    association :access_role
    agreement_type { 'Production Contract' }
    effective_from { Date.current }
    active { true }
    rule_data { {} }

    trait :with_dues do
      rule_data do
        {
          'Deductions' => {
            'Dues' => { 'Rule' => '2.5% of gross pre-tax salary', 'Type' => 'Dues', 'Amount' => nil, 'Frequency' => 'week' }
          }
        }
      end
    end

    trait :aea_production do
      association :union_association, factory: %i[union aea]
      agreement_type { 'Production' }
      rule_data do
        {
          'title' => 'Actor (General Title)',
          'Weekly Minimum (Musical)' => '2717',
          'Weekly Minimum (Dramatic)' => '2717',
          'Weekly Increments' => {
            'Principal Increment' => { 'Type' => 'Principal Increment', 'Amount' => '62', 'Frequency By' => 'role' },
            'Swing Increment' => { 'Type' => 'Swing Increment', 'Rule' => '6% of actor minimum', 'Frequency By' => 'week' },
            'Dance Captain Increment' => { 'Type' => 'Dance Captain Increment', 'Rule' => '20% of actor minimum', 'Frequency By' => 'week' },
            'Media Fee' => { 'Type' => 'Media Fee', 'Amount' => '67.93', 'Frequency By' => 'week' }
          },
          'Non-Weekly Compensation' => {
            'Understudy Performance Bump' => { 'Type' => 'Understudy Performance Bump', 'Rule' => '1/8th of own salary per performance' },
            'Tech Bump' => { 'Type' => 'Tech Bump', 'Rule' => '1/6th of own salary' }
          },
          'Deductions' => {
            'Dues' => { 'Rule' => '2.5% of gross pre-tax salary', 'Type' => 'Dues', 'Amount' => nil, 'Frequency' => 'week' },
            '401K' => { 'Rule' => '3% employee', 'Type' => '401K', 'Amount' => nil, 'Frequency' => 'week' }
          },
          'Employer Fringes' => {},
          'Salary Adjustments' => {},
          'Leave Policies' => {
            'Sick Leave' => '1 performance per 4 weeks, capped',
            'Personal Days' => '2 unpaid/year, 3rd after 26 weeks'
          }
        }
      end
    end

    trait :aea_development do
      association :union_association, factory: %i[union aea]
      agreement_type { 'Development' }
      rule_data do
        {
          'title' => 'Actor (General Title)',
          'Weekly Minimum (Tier - 1)' => '625',
          'Weekly Minimum (Tier - 2)' => '1040',
          'Weekly Minimum (Tier - 3)' => '1384',
          'Salary Adjustments' => {
            'Overtime Policy' => { 'Type' => 'Overtime Policy', 'Amount' => '46', 'Frequency By' => 'week' },
            'Stage Manager Pre Pro' => { 'Type' => 'Stage Manager Pre Pro', 'Level' => 'Tier - 1', 'Rule' => '1/6 th salary * 3 days' }
          },
          'Weekly Increments' => {
            'Media Fee' => { 'Type' => 'Media Fee', 'Rule' => '2% Production Contract Salary', 'Frequency' => 'week' }
          },
          'Deductions' => {
            'Dues' => { 'Rule' => '2.5% of gross pre-tax salary', 'Type' => 'Dues', 'Amount' => nil, 'Frequency' => 'week' }
          },
          'Employer Fringes' => {
            'Health' => { 'Rule' => nil, 'Type' => 'Health', 'Amount' => '$181', 'Frequency' => 'week' },
            'Pension' => { 'Rule' => '8.00% of weekly salary', 'Type' => 'Pension', 'Amount' => nil, 'Frequency' => 'week' }
          },
          'Leave Policies' => {
            'Sick Leave' => '1 performance per 4 weeks, capped'
          }
        }
      end
    end

    trait :atpam_broadway do
      association :union_association, factory: %i[union atpam]
      agreement_type { 'Broadway' }
      rule_data do
        {
          'title' => 'Company Manager',
          'Weekly Minimum' => '2918.15',
          'Salary Adjustments' => {
            'Vacation' => { 'Rule' => '8.50%', 'Type' => 'Vacation', 'Amount' => nil, 'Frequency' => 'week' }
          },
          'Deductions' => {
            'Dues' => { 'Rule' => '3.75% (Salary + Vacation)', 'Type' => 'Dues', 'Amount' => nil, 'Frequency' => 'week' },
            '401K' => { 'Rule' => nil, 'Type' => '401K', 'Amount' => nil, 'Frequency' => 'week' }
          },
          'Employer Fringes' => {
            'Health' => { 'Rule' => nil, 'Type' => 'Health', 'Amount' => '$235', 'Frequency' => 'week' },
            'Pension' => { 'Rule' => '8% (Salary + Vacation)', 'Type' => 'Pension', 'Amount' => nil, 'Frequency' => 'week' },
            'Annuity' => { 'Rule' => '10.5% (Salary + Vacation)', 'Type' => 'Annuity ', 'Amount' => nil, 'Frequency' => 'week' }
          }
        }
      end
    end

    trait :atpam_development do
      association :union_association, factory: %i[union atpam]
      agreement_type { 'Development' }
      rule_data do
        {
          'title' => 'Company Manager',
          'Weekly Minimum' => '1200',
          'Salary Adjustments' => {
            'Vacation' => { 'Rule' => '8.50%', 'Type' => 'Vacation', 'Amount' => nil, 'Frequency' => 'week' }
          },
          'Deductions' => {
            'Dues' => { 'Rule' => '3.75% (Salary + Vacation)', 'Type' => 'Dues', 'Amount' => nil, 'Frequency' => 'week' }
          },
          'Employer Fringes' => {
            'Health' => { 'Rule' => nil, 'Type' => 'Health', 'Amount' => '$235', 'Frequency' => 'week' },
            'Pension' => { 'Rule' => '8% (Salary + Vacation)', 'Type' => 'Pension', 'Amount' => nil, 'Frequency' => 'week' },
            'Annuity' => { 'Rule' => '10.5% (Salary + Vacation)', 'Type' => 'Annuity ', 'Amount' => nil, 'Frequency' => 'week' }
          }
        }
      end
    end
  end
end
