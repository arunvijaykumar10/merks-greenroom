# frozen_string_literal: true

class PayrollConfigurationService
  include Singleton

  def initialize
    @rules = load_rules_from_database
    @tax_tables = load_tax_tables
  end

  def self.rules = instance.rules
  def self.tax_tables = instance.tax_tables

  attr_reader :rules, :tax_tables

  private

  def load_rules_from_database = PayrollRule.all.index_by(&:name)
  def load_tax_tables = TaxTable.where(year: Date.current.year).index_by(&:state)
end
