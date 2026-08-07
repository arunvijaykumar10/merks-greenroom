require 'rails_helper'

RSpec.describe FringeCost, type: :model do
  describe 'includes' do
    it 'includes Discard::Model' do
      expect(described_class.included_modules).to include(Discard::Model)
    end
  end

  describe 'associations' do
    it { is_expected.to belong_to(:payroll_line_item) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:category) }
    it { is_expected.to validate_presence_of(:amount) }
    it { is_expected.to validate_numericality_of(:amount).is_greater_than(0) }
    it { is_expected.to validate_inclusion_of(:category).in_array(%w[vacation workers_comp payroll_fee]) }
  end

  describe 'scopes' do
    it 'has by_category scope' do
      expect(described_class).to respond_to(:by_category)
    end
  end
end
