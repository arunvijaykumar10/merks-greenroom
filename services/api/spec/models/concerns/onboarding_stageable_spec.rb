require 'rails_helper'

RSpec.describe OnboardingStageable, type: :concern do
  let(:dummy_class) do
    Class.new(ApplicationRecord) do
      self.table_name = 'companies'
      include OnboardingStageable
    end
  end

  let(:dummy_instance) { dummy_class.new }

  describe 'associations' do
    it 'has many onboarding_stages' do
      expect(dummy_class.reflect_on_association(:onboarding_stages)).to be_present
      expect(dummy_class.reflect_on_association(:onboarding_stages).macro).to eq(:has_many)
      expect(dummy_class.reflect_on_association(:onboarding_stages).options[:as]).to eq(:stageable)
      expect(dummy_class.reflect_on_association(:onboarding_stages).options[:dependent]).to eq(:destroy)
    end
  end

  describe 'instance methods' do
    let(:mock_stages) { double('onboarding_stages') }
    let(:mock_stage) { double('stage', status: 'completed') }

    before do
      allow(dummy_instance).to receive(:onboarding_stages).and_return(mock_stages)
    end

    describe '#stage_completed?' do
      it 'checks if stage is completed' do
        allow(mock_stages).to receive(:where).with(stage_key: 'test', status: 'completed').and_return(mock_stages)
        allow(mock_stages).to receive(:exists?).and_return(true)
        expect(dummy_instance.stage_completed?('test')).to be true
      end
    end

    describe '#stage_skipped?' do
      it 'checks if stage is skipped' do
        allow(mock_stages).to receive(:where).with(stage_key: 'test', status: 'skipped').and_return(mock_stages)
        allow(mock_stages).to receive(:exists?).and_return(true)
        expect(dummy_instance.stage_skipped?('test')).to be true
      end
    end

    describe '#stage_pending?' do
      it 'checks if stage is pending' do
        allow(mock_stages).to receive(:where).with(stage_key: 'test', status: 'pending').and_return(mock_stages)
        allow(mock_stages).to receive(:exists?).and_return(true)
        expect(dummy_instance.stage_pending?('test')).to be true
      end
    end

    describe '#mark_stage_completed' do
      it 'marks stage as completed' do
        allow(mock_stages).to receive(:find_or_create_by).with(stage_key: 'test').and_yield(mock_stage)
        allow(mock_stage).to receive(:status=)
        allow(mock_stage).to receive(:completed_at=)
        allow(mock_stage).to receive(:updated_by=)
        dummy_instance.mark_stage_completed('test')
      end
    end

    describe '#mark_stage_skipped' do
      it 'marks stage as skipped' do
        allow(mock_stages).to receive(:find_or_create_by).with(stage_key: 'test').and_yield(mock_stage)
        allow(mock_stage).to receive(:status=)
        allow(mock_stage).to receive(:skipped_at=)
        allow(mock_stage).to receive(:updated_by=)
        dummy_instance.mark_stage_skipped('test')
      end
    end

    describe '#get_stage_status' do
      it 'returns stage status or pending' do
        allow(mock_stages).to receive(:find_by).with(stage_key: 'test').and_return(mock_stage)
        expect(dummy_instance.get_stage_status('test')).to eq('completed')
      end

      it 'returns pending when stage not found' do
        allow(mock_stages).to receive(:find_by).with(stage_key: 'test').and_return(nil)
        expect(dummy_instance.get_stage_status('test')).to eq('pending')
      end
    end

    describe '#completed_stages' do
      it 'returns completed stage keys' do
        allow(mock_stages).to receive(:completed).and_return(mock_stages)
        allow(mock_stages).to receive(:pluck).with(:stage_key).and_return(['stage1'])
        expect(dummy_instance.completed_stages).to eq(['stage1'])
      end
    end

    describe '#skipped_stages' do
      it 'returns skipped stage keys' do
        allow(mock_stages).to receive(:skipped).and_return(mock_stages)
        allow(mock_stages).to receive(:pluck).with(:stage_key).and_return(['stage2'])
        expect(dummy_instance.skipped_stages).to eq(['stage2'])
      end
    end

    describe '#pending_stages' do
      it 'returns pending stage keys' do
        allow(mock_stages).to receive(:pending).and_return(mock_stages)
        allow(mock_stages).to receive(:pluck).with(:stage_key).and_return(['stage3'])
        expect(dummy_instance.pending_stages).to eq(['stage3'])
      end
    end
  end
end
