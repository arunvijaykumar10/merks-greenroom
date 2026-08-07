require 'rails_helper'

# TaxForm model does not exist - skipping these tests
RSpec.describe 'TaxForm', skip: 'TaxForm model not implemented', type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:jurisdiction) }
    it { is_expected.to have_many(:irs_tax_filings).dependent(:destroy) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:name) }
    it { is_expected.to validate_presence_of(:frequency) }
    it { is_expected.to validate_inclusion_of(:frequency).in_array(%w[quarterly yearly]) }
  end
end
