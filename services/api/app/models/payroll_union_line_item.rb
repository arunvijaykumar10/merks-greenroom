class PayrollUnionLineItem < ApplicationRecord
  belongs_to :payroll_run
  belongs_to :payroll_line_item
  belongs_to :payee
  belongs_to :union_association, class_name: 'Union'
  belongs_to :employee, class_name: 'Payee', optional: true

  scope :by_union, ->(union_id) { where(union_association_id: union_id) }
  scope :by_job_title, ->(title) { where(job_title: title) }

  def gross_salary
    union_data['amount'] || 0.0
  end

  def status
    union_data['status']
  end

  def breakdown
    {
      dues_2_5_percent: union_data['dues_2_5_percent'] || 0.0,
      health: union_data['health'] || 0.0,
      pensions_6_percent: union_data['pensions_6_percent'] || 0.0,
      k401_1_percent: union_data['k401_1_percent'] || 0.0,
      k401_3_percent: union_data['k401_3_percent'] || 0.0,
      deferral_rate: union_data['deferral_rate'] || 0.0
    }
  end
end
