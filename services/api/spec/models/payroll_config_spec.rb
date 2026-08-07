require 'rails_helper'

RSpec.describe PayrollConfig, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:company) }
  end

  describe 'validations' do
    subject { build(:payroll_config) }

    it { is_expected.to belong_to(:company) }

    it 'is valid with valid attributes' do
      expect(subject).to be_valid
    end

    it 'is invalid without a company' do
      config = build(:payroll_config, company: nil)
      config.valid?(:submit_for_review)
      expect(config.errors[:company]).to include(CANT_BE_BLANK)
    end

    it 'is invalid without a frequency' do
      config = build(:payroll_config, frequency: nil)
      config.valid?(:submit_for_review)
      expect(config.errors[:frequency]).to include(CANT_BE_BLANK)
    end

    it 'is invalid without a period' do
      config = build(:payroll_config, period: nil)
      config.valid?(:submit_for_review)
      expect(config.errors[:period]).to include(CANT_BE_BLANK)
    end

    it 'is invalid without a start_date' do
      config = build(:payroll_config, start_date: nil)
      config.valid?(:submit_for_review)
      expect(config.errors[:start_date]).to include(CANT_BE_BLANK)
    end

    it 'is invalid without a check_start_number' do
      config = build(:payroll_config, check_start_number: nil)
      config.valid?(:submit_for_review)
      expect(config.errors[:check_start_number]).to include(CANT_BE_BLANK)
    end

    it 'is invalid with non-numeric check_start_number' do
      config = build(:payroll_config, check_start_number: 'abc123')
      config.valid?(:submit_for_review)
      expect(config.errors[:check_start_number]).to include('must contain only numbers')
    end

    it 'is invalid with check_start_number longer than 6 digits' do
      config = build(:payroll_config, check_start_number: '1234567')
      config.valid?(:submit_for_review)
      expect(config.errors[:check_start_number]).to include('is too long (maximum is 6 characters)')
    end

    it 'is valid with numeric check_start_number within length limit' do
      config = build(:payroll_config, check_start_number: '123456')
      expect(config).to be_valid(:submit_for_review)
    end
  end

  describe 'scopes' do
    let!(:active_config) { create(:payroll_config, active: true) }
    let!(:inactive_config) { create(:payroll_config, active: false) }
    let!(:approved_config) { create(:payroll_config, approved: true) }
    let!(:pending_config) { create(:payroll_config, approved: false) }

    describe '.active' do
      it 'returns only active payroll configs' do
        expect(described_class.active).to include(active_config)
        expect(described_class.active).not_to include(inactive_config)
      end
    end

    describe '.approved' do
      it 'returns only approved payroll configs' do
        expect(described_class.approved).to include(approved_config)
        expect(described_class.approved).not_to include(pending_config)
      end
    end

    describe '.pending_approval' do
      it 'returns only pending approval payroll configs' do
        expect(described_class.pending_approval).to include(pending_config)
        expect(described_class.pending_approval).not_to include(approved_config)
      end
    end
  end

  describe 'instance methods' do
    describe '#update_filling_status' do
      it 'sets status to incomplete when no fields are filled' do
        config = build(:payroll_config, frequency: nil, period: nil, start_date: nil, check_start_number: nil)
        config.save(validate: false)
        expect(config.filling_status).to eq('incomplete')
      end

      it 'sets status to complete when all fields are filled' do
        config = build(:payroll_config)
        config.save
        expect(config.filling_status).to eq('complete')
      end

      it 'sets status to partially_complete when some fields are filled' do
        config = build(:payroll_config, frequency: 'monthly', period: nil, start_date: nil, check_start_number: nil)
        config.save(validate: false)
        expect(config.filling_status).to eq('partially_complete')
      end
    end
  end
end
