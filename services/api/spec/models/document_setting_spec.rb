require 'rails_helper'

RSpec.describe DocumentSetting, type: :model do
  let(:company) { create(:company) }

  describe 'associations' do
    it { is_expected.to belong_to(:company) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:name) }
    it { is_expected.to validate_presence_of(:doc_type) }

    it 'validates uniqueness of name scoped to company' do
      create(:document_setting, company: company, name: DOCUMENT_NAME)
      duplicate = build(:document_setting, company: company, name: DOCUMENT_NAME)
      expect(duplicate).not_to be_valid
      expect(duplicate.errors[:name]).to include('has already been taken')
    end

    it 'allows same name for different companies' do
      other_company = create(:company)
      create(:document_setting, company: company, name: DOCUMENT_NAME)
      duplicate = build(:document_setting, company: other_company, name: DOCUMENT_NAME)
      expect(duplicate).to be_valid
    end
  end
end
