require 'rails_helper'

RSpec.describe TaxFiling, type: :model do
  subject { build(:tax_filing, company: company) }

  let(:company) { create(:company) }

  describe 'associations' do
    it { is_expected.to belong_to(:company) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:filing_type) }
    it { is_expected.to validate_inclusion_of(:filing_type).in_array(%w[Q1 Q2 Q3 Q4 YEARLY]) }

    it 'validates presence of due_at when not set by callback' do
      tax_filing = described_class.new(company: company, filing_type: 'INVALID')
      tax_filing.valid?
      expect(tax_filing.errors[:due_at]).to include("can't be blank")
    end
  end

  describe 'callbacks' do
    context 'set_default_due_date' do
      it 'sets default due date for Q1' do
        tax_filing = build(:tax_filing, company: company, filing_type: 'Q1', due_at: nil)
        tax_filing.valid?
        expect(tax_filing.due_at).to eq(DateTime.new(Date.current.year, 4, 11))
      end

      it 'sets default due date for Q4' do
        tax_filing = build(:tax_filing, company: company, filing_type: 'Q4', due_at: nil)
        tax_filing.valid?
        expect(tax_filing.due_at).to eq(DateTime.new(Date.current.year + 1, 1, 11))
      end

      it 'does not override existing due_at' do
        custom_date = DateTime.new(2024, 3, 15)
        tax_filing = build(:tax_filing, company: company, filing_type: 'Q1', due_at: custom_date)
        tax_filing.valid?
        expect(tax_filing.due_at).to eq(custom_date)
      end
    end
  end

  describe 'validate_due_date' do
    it 'allows valid Q1 due date' do
      tax_filing = build(:tax_filing, company: company, filing_type: 'Q1', due_at: Date.new(Date.current.year, 4, 10))
      expect(tax_filing).to be_valid
    end

    it 'rejects Q1 due date after April 15' do
      tax_filing = build(:tax_filing, company: company, filing_type: 'Q1', due_at: Date.new(Date.current.year, 4, 16))
      expect(tax_filing).not_to be_valid
      expect(tax_filing.errors[:due_at]).to include('cannot be after April 15')
    end

    it 'rejects YEARLY due date after January 31' do
      tax_filing = build(:tax_filing, company: company, filing_type: 'YEARLY',
                                      due_at: Date.new(Date.current.year + 1, 2, 1))
      expect(tax_filing).not_to be_valid
      expect(tax_filing.errors[:due_at]).to include('cannot be after January 31')
    end
  end
end
