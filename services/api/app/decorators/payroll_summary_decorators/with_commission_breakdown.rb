# frozen_string_literal: true

module PayrollSummaryDecorators
  class WithCommissionBreakdown < PayrollSummaryDecorator
    def commission_breakdown
      {
        agent_commissions: agent_commissions_total,
        manager_commissions: manager_commissions_total,
        total_commissions: total_commissions
      }
    end

    def agents_list = third_party_list_by_type('agent')
    def managers_list = third_party_list_by_type('manager')

    private

    def agent_commissions_total = third_parties.where(third_party_type: 'agent').sum(:amount)
    def manager_commissions_total = third_parties.where(third_party_type: 'manager').sum(:amount)
    def total_commissions = agent_commissions_total + manager_commissions_total
    def third_parties = payroll_summary.payroll_third_parties

    def third_party_list_by_type(type)
      third_parties.where(third_party_type: type).map do |tp|
        {
          name: tp.payee.full_name,
          commission: tp.amount,
          employees: tp.associated_employees.count
        }
      end
    end
  end
end
