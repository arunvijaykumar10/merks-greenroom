require 'rails_helper'

RSpec.describe Document, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:documentable) }
    it { is_expected.to belong_to(:uploaded_by).class_name('UserProfile').optional }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:document_category) }
    it { is_expected.to validate_presence_of(:document_type) }
    it { is_expected.to validate_presence_of(:file) }
    # version is automatically set by the model, so we don't test presence validation
    it { is_expected.to validate_numericality_of(:version).is_greater_than(0) }
    it { is_expected.to validate_inclusion_of(:document_category).in_array(Document::DOCUMENT_CATEGORIES) }
  end

  describe 'scopes' do
    let(:company) { create(:company) }
    let(:payee) { create(:payee) }
    let!(:signature_doc) { create(:document, :company_signature, documentable: company) }
    let!(:tax_form_doc) { create(:document, :payee_tax_form, documentable: payee) }

    it 'filters by company_signatures' do
      expect(described_class.company_signatures).to include(signature_doc)
      expect(described_class.company_signatures).not_to include(tax_form_doc)
    end

    it 'filters by payee_tax_forms' do
      expect(described_class.payee_tax_forms).to include(tax_form_doc)
      expect(described_class.payee_tax_forms).not_to include(signature_doc)
    end
  end

  describe 'version management' do
    let(:payee) { create(:payee) }

    it 'sets version to 1 for first document' do
      document = create(:document, :payee_tax_form, documentable: payee, document_type: 'w4_form')
      expect(document.version).to eq(1)
    end

    it 'increments version for same document type' do
      first_doc = create(:document, :payee_tax_form, documentable: payee, document_type: 'w4_form')
      expect(first_doc.version).to eq(1)

      # Reload to ensure the first document is persisted
      first_doc.reload

      second_doc = build(:document, :payee_tax_form, documentable: payee, document_type: 'w4_form')
      # Don't set version explicitly, let the callback handle it
      second_doc.version = nil
      second_doc.save!
      expect(second_doc.version).to eq(2)
    end
  end
end
