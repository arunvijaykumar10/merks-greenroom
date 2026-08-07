require 'rails_helper'

RSpec.describe CompanyAccessLog, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:user_profile) }
    it { is_expected.to belong_to(:company) }
  end

  describe 'validations' do
    subject { build(:company_access_log) }

    it { is_expected.to validate_presence_of(:user_profile) }
    it { is_expected.to validate_presence_of(:company) }
    it { is_expected.to validate_presence_of(:action_type) }

    it {
      expect(subject).to validate_inclusion_of(:action_type).in_array(%w[login switch_company view_dashboard logout])
    }
  end
end
