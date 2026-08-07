# frozen_string_literal: true

module PayrollSummaryDecorators
  class WithTaxBreakdown < PayrollSummaryDecorator
    def tax_breakdown
      {
        federal_income_tax: calculate_federal_tax,
        state_income_tax: calculate_state_tax,
        social_security: calculate_social_security,
        medicare: calculate_medicare
      }
    end

    def formatted_tax_breakdown = tax_breakdown.transform_values { format_currency(it) }

    private

    def calculate_federal_tax = calculate_tax_by_category('Federal Income Tax')
    def calculate_state_tax = calculate_tax_by_category('State', partial_match: true)
    def calculate_social_security = calculate_tax_by_category('Social Security')
    def calculate_medicare = calculate_tax_by_category('Medicare')

    def calculate_tax_by_category(category, partial_match: false)
      line_items.sum do |item|
        breakdown = item.line_item_data.dig('taxes', 'breakdowns')
        next 0 unless breakdown

        tax = if partial_match
                breakdown.find { |t| t['category']&.include?(category) }
              else
                breakdown.find { |t| t['category'] == category }
              end

        tax&.dig('amount')&.to_f || 0
      end
    end

    def format_currency(amount) = ActionController::Base.helpers.number_to_currency(amount)
    def line_items = payroll_summary.payroll_line_items.where(payrollable_type: 'PayrollEmployee')
  end
end
