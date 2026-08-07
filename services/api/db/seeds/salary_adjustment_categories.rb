# Salary Adjustment Categories Seed Data
categories = [
  { name: '+/- Performance', code: 'PERF', category_type: 'performance' },
  { name: 'Overage', code: 'OVER', category_type: 'overage' },
  { name: 'Royalty', code: 'ROYAL', category_type: 'royalty' },
  { name: 'Net Profit Participation', code: 'NPP', category_type: 'profit' },
  { name: 'Meal Penalty', code: 'MEAL_PEN', category_type: 'penalty' },
  { name: 'Vacation Pay', code: 'VAC_PAY', category_type: 'vacation' },
  { name: 'Sick Pay', code: 'SICK_PAY', category_type: 'sick' },
  { name: 'Lateness', code: 'LATE', category_type: 'penalty' },
  { name: 'Bereavement', code: 'BEREAVE', category_type: 'bereavement' }
]

categories.each do |category_attrs|
  SalaryAdjustmentCategory.find_or_create_by(code: category_attrs[:code]) do |category|
    category.name = category_attrs[:name]
    category.category_type = category_attrs[:category_type]
    category.active = true
  end
end

Rails.logger.debug { "Created #{categories.count} salary adjustment categories" }
