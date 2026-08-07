require 'rails_helper'

RSpec.describe CompanyApprovalJob, type: :job do
  let(:company) { create(:company) }
  let(:company_review) { create(:company_review, company: company) }

  describe '#perform' do
    it 'approves the company' do
      described_class.new.perform(company.id)
      expect(company.reload.approved).to be true
    end

    it 'approves bank_config when it exists' do
      bank_config = create(:bank_config, company: company)
      described_class.new.perform(company.id)
      expect(bank_config.reload.approved).to be true
    end

    it 'approves payroll_config when it exists' do
      payroll_config = create(:payroll_config, company: company)
      described_class.new.perform(company.id)
      expect(payroll_config.reload.approved).to be true
    end

    it 'approves company_union_configuration when it exists' do
      union_config = create(:company_union_configuration, company: company)
      described_class.new.perform(company.id)
      expect(union_config.reload.approved).to be true
    end

    it 'handles missing related records gracefully' do
      expect { described_class.new.perform(company.id) }.not_to raise_error
      expect(company.reload.approved).to be true
    end

    it 'runs within a transaction' do
      expect(ActiveRecord::Base).to receive(:transaction).at_least(:once).and_call_original
      described_class.new.perform(company.id)
    end

    it 'rolls back on error' do
      allow_any_instance_of(Company).to receive(:update!).and_raise(StandardError)
      expect { described_class.new.perform(company.id) }.to raise_error(StandardError)
      expect(company.reload.approved).to be_falsy
    end

    it 'does not update onboarded status when no payees are onboarded' do
      company_member = create(:company_member, company: company)
      create(:payee, payable: company_member, onboarded: false)

      described_class.new.perform(company.id)

      expect(company.reload.onboarded).to be_falsy
    end
  end
end
