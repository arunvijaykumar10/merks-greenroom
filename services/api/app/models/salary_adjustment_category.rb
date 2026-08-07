class SalaryAdjustmentCategory < ApplicationRecord
  has_many :payroll_salary_adjustments, dependent: :destroy

  validates :name, :code, :category_type, presence: true
  validates :code, uniqueness: true

  scope :active, -> { where(active: true) }
  scope :by_type, ->(type) { where(category_type: type) }

  def self.performance_categories
    where(category_type: %w[performance overage royalty profit])
  end

  def self.penalty_categories
    where(category_type: %w[penalty lateness])
  end

  def self.benefit_categories
    where(category_type: %w[vacation sick bereavement])
  end
end
