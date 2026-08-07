require 'rails_helper'

RSpec.describe YearEndForm, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:payee) }
  end

  describe 'validations' do
    it { is_expected.to validate_inclusion_of(:form_type).in_array(%w[W2 1099-NEC 1099-MISC]) }
    it { is_expected.to validate_presence_of(:tax_year) }
    it { is_expected.to validate_numericality_of(:tax_year).is_greater_than(1900) }
  end

  describe 'scopes' do
    it 'has by_year scope' do
      expect(described_class).to respond_to(:by_year)
    end

    it 'has by_form_type scope' do
      expect(described_class).to respond_to(:by_form_type)
    end

    it 'has issued scope' do
      expect(described_class).to respond_to(:issued)
    end

    it 'has pending scope' do
      expect(described_class).to respond_to(:pending)
    end
  end
end
