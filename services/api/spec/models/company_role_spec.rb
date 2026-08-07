require 'rails_helper'

RSpec.describe CompanyRole, type: :model do
  describe 'includes' do
    it 'includes Discard::Model for soft delete functionality' do
      expect(described_class.included_modules).to include(Discard::Model)
    end
  end

  describe 'associations' do
    it 'belongs to company' do
      association = described_class.reflect_on_association(:company)
      expect(association.macro).to eq(:belongs_to)
    end

    it 'has many company members with restrict_with_error dependency' do
      association = described_class.reflect_on_association(:company_members)
      expect(association.macro).to eq(:has_many)
      expect(association.options[:dependent]).to eq(:restrict_with_error)
    end
  end

  describe 'validations' do
    it 'has presence validation for name' do
      validator = described_class.validators.find do |v|
        v.is_a?(ActiveRecord::Validations::PresenceValidator) && v.attributes.include?(:name)
      end
      expect(validator).to be_present
    end

    it 'has uniqueness validation for name scoped to company_id' do
      validator = described_class.validators.find do |v|
        v.is_a?(ActiveRecord::Validations::UniquenessValidator) && v.attributes.include?(:name)
      end
      expect(validator).to be_present
      expect(validator.options[:scope]).to eq(:company_id)
    end
  end

  describe 'scopes' do
    it 'has active scope defined' do
      expect(described_class).to respond_to(:active)
    end

    it 'has inactive scope defined' do
      expect(described_class).to respond_to(:inactive)
    end
  end

  describe 'model definition' do
    it 'is defined as an ActiveRecord model' do
      expect(described_class.superclass).to eq(ApplicationRecord)
    end

    it 'has the correct table name' do
      expect(described_class.table_name).to eq('company_roles')
    end
  end
end
