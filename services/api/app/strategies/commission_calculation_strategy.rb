# frozen_string_literal: true

module CommissionCalculationStrategy
  class Base
    def initialize(employee, config)
      @employee = employee
      @config = config
    end

    def calculate
      raise NotImplementedError
    end

    protected

    attr_reader :employee, :config
  end

  class Percentage < Base
    def calculate
      return 0 unless employee && percentage

      commission_base = calculate_base
      (commission_base * percentage / 100).round(2)
    end

    protected

    def calculate_base
      employee.total_gross_wages - employee.union_pretax_deductions
    end

    def percentage = config[:rate] || config[:percentage]
  end

  class Tiered < Percentage
    def calculate
      base = calculate_base
      applicable_tier = tiers.reverse.find { |tier| base >= tier[:threshold] }
      return 0 unless applicable_tier

      (base * applicable_tier[:rate] / 100).round(2)
    end

    private

    def tiers = config[:tiers]
  end

  class FlatRate < Base
    def calculate = config[:amount]
  end

  class Hybrid < Base
    def calculate
      flat = config[:flat_rate]
      percentage_calc = Percentage.new(employee, { rate: config[:percentage] }).calculate
      flat + percentage_calc
    end
  end

  def self.for(employee, commission_config)
    case commission_config[:type]
    when 'percentage' then Percentage.new(employee, commission_config)
    when 'tiered' then Tiered.new(employee, commission_config)
    when 'flat' then FlatRate.new(employee, commission_config)
    when 'hybrid' then Hybrid.new(employee, commission_config)
    else Percentage.new(employee, commission_config)
    end
  end
end
