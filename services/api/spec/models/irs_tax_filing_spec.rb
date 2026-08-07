require 'rails_helper'

RSpec.describe IrsTaxFiling, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:tax_form) }
    it { is_expected.to belong_to(:company) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:year) }
    it { is_expected.to validate_presence_of(:status) }
    it { is_expected.to validate_inclusion_of(:quarter).in_range(1..4).allow_nil }
  end

  describe 'scopes' do
    let(:year) { 2024 }

    it { expect(described_class).to respond_to(:q1) }
    it { expect(described_class).to respond_to(:q2) }
    it { expect(described_class).to respond_to(:q3) }
    it { expect(described_class).to respond_to(:q4) }
    it { expect(described_class).to respond_to(:yearly) }
  end
end
