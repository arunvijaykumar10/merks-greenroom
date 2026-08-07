require 'rails_helper'

RSpec.describe PayrollThirdPartiesController, type: :controller do
  let(:payee) { create(:payee, :contractor, payable: create(:company_member, company: company)) }

  it_behaves_like 'basic controller setup'

  def destroy_third_party(third_party_id)
    delete :destroy, params: {
      company_id: company.id,
      payroll_run_id: payroll_run.id,
      id: third_party_id
    }
  end

  def bulk_delete_third_parties(third_party_ids)
    post :bulk, params: {
      company_id: company.id,
      payroll_run_id: payroll_run.id,
      delete: third_party_ids
    }
  end

  describe 'Third Party Foreign Key Constraint Handling' do
    it_behaves_like 'multiple third party records handling', :destroy_third_party, :bulk_delete_third_parties
    it_behaves_like 'foreign key constraint handling', :payroll_third_party, :destroy_third_party,
                    :bulk_delete_third_parties
  end
end
