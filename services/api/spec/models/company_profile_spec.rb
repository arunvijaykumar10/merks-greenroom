require 'rails_helper'

RSpec.describe CompanyProfile, type: :model do
  describe 'associations' do
    it 'has many addresses as addressable with dependent destroy' do
      association = described_class.reflect_on_association(:addresses)
      expect(association.macro).to eq(:has_many)
      expect(association.options[:as]).to eq(:addressable)
      expect(association.options[:dependent]).to eq(:destroy)
    end
  end

  describe 'nested attributes' do
    it 'accepts nested attributes for addresses with allow_destroy' do
      expect(described_class.nested_attributes_options[:addresses]).to include(
        allow_destroy: true
      )
    end
  end

  describe 'model definition' do
    it 'is defined as an ActiveRecord model' do
      expect(described_class.superclass).to eq(ApplicationRecord)
    end

    it 'has the correct table name' do
      expect(described_class.table_name).to eq('company_profiles')
    end
  end
end
