# frozen_string_literal: true

module PayrollSummaryDecorators
  class WithDeductionBreakdown < PayrollSummaryDecorator
    def deduction_breakdown
      {
        union_dues: union_dues_total,
        k401: k401_total,
        agent_fees: agent_fees_total,
        manager_fees: manager_fees_total,
        child_trust: child_trust_total
      }
    end

    private

    def union_dues_total
      employees.sum do |emp|
        emp.line_item_data.dig('deductions', 'breakdowns')&.find { |d| d['category'] == 'Union/Pretax' }&.dig('amount')&.to_f || 0
      end
    end

    def k401_total = employees.sum { it.payroll_deductions.where(deduction_type: '401k').sum(:amount) }
    # Assuming 50/50 split
    def agent_fees_total = employees.sum { it.representatives_deductions * 0.5 }
    def manager_fees_total = employees.sum { it.representatives_deductions * 0.5 }
    def child_trust_total = third_parties.where(third_party_type: 'child_trust').sum(:amount)
    def employees = payroll_summary.payroll_employees
    def third_parties = payroll_summary.payroll_third_parties
  end
end
