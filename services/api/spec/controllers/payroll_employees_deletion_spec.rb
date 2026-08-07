require 'rails_helper'

RSpec.describe PayrollEmployeesController, type: :controller do
  let(:payee) { create(:payee, :employee, payable: create(:company_member, company: company)) }

  it_behaves_like 'basic controller setup'

  describe 'DELETE #destroy' do
    it_behaves_like 'employee deletion scenarios'
    it_behaves_like 'employee deletion error handling'
    it_behaves_like 'third party foreign key cleanup'
  end

  describe 'POST #bulk' do
    it_behaves_like 'employee bulk operations'
  end
end
