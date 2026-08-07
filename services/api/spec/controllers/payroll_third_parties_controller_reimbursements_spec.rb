require 'rails_helper'

RSpec.describe PayrollThirdPartiesController, type: :controller do
  it_behaves_like 'basic controller setup'

  describe 'reimbursements total calculation in third parties' do
    it_behaves_like 'third party reimbursements'
  end
end
