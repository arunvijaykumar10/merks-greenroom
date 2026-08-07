require 'rails_helper'

RSpec.describe PayrollOneTimePayee, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:payroll_run) }
    it { is_expected.to have_many(:addresses).dependent(nil) }
    it { is_expected.to have_one_attached(:receipt) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:company_name) }
    it { is_expected.to validate_presence_of(:ein) }
    it { is_expected.to validate_presence_of(:created_by) }
  end

  describe 'nested attributes' do
    it { is_expected.to accept_nested_attributes_for(:addresses).allow_destroy(true) }
  end
end
