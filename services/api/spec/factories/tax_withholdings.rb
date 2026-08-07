FactoryBot.define do
  factory :tax_withholding do
    association :payroll_line_item
    jurisdiction { 'federal' }
    tax_type { 'income_tax' }
    rate { 0.12 }
    amount { 120.0 }
  end
end
