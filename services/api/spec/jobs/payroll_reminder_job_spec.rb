require 'rails_helper'

RSpec.describe PayrollReminderJob, type: :job do
  include ActiveSupport::Testing::TimeHelpers

  let(:company) { create(:company) }
  let(:user_profile) { create(:user_profile, email: 'owner@example.com') }

  before do
    company.update!(owned_by: user_profile)
  end

  describe '#perform' do
    context 'when payroll is due in 3 days' do
      let!(:payroll_config) do
        create(:payroll_config,
               company: company,
               frequency: 'weekly',
               start_date: Date.current + 3.days,
               active: true,
               approved: true)
      end

      it 'sends reminder notification via Solid Cable' do
        expect(ActionCable.server).to receive(:broadcast)
          .with(
            "company_#{company.id}",
            hash_including(
              type: 'payroll_reminder',
              company_id: company.id,
              frequency: 'weekly',
              priority: 'high'
            )
          )

        described_class.new.perform
      end
    end

    context 'when payroll is not due in 3 days' do
      let!(:payroll_config) do
        create(:payroll_config,
               company: company,
               frequency: 'weekly',
               start_date: Date.current + 7.days,
               active: true,
               approved: true)
      end

      it 'does not send reminder notification' do
        expect(ActionCable.server).not_to receive(:broadcast)
        described_class.new.perform
      end
    end

    context 'when config is not active or approved' do
      let!(:payroll_config) do
        create(:payroll_config,
               company: company,
               frequency: 'weekly',
               start_date: Date.current + 3.days,
               active: false,
               approved: false)
      end

      it 'skips inactive configs' do
        expect(ActionCable.server).not_to receive(:broadcast)
        described_class.new.perform
      end
    end

    context 'when reminder fails' do
      let!(:payroll_config) do
        create(:payroll_config,
               company: company,
               frequency: 'weekly',
               start_date: Date.current + 3.days,
               active: true,
               approved: true)
      end

      it 'logs error and continues' do
        allow(ActionCable.server).to receive(:broadcast).and_raise(StandardError.new('Broadcast failed'))
        expect(Rails.logger).to receive(:error).with(/Failed to send payroll reminder/)

        expect { described_class.new.perform }.not_to raise_error
      end
    end

    context 'bi-weekly frequency' do
      let!(:payroll_config) do
        create(:payroll_config,
               company: company,
               frequency: 'bi_weekly',
               start_date: Date.current - 11.days,
               active: true,
               approved: true)
      end

      it 'sends reminder for bi-weekly payroll' do
        expect(ActionCable.server).to receive(:broadcast)
          .with(
            "company_#{company.id}",
            hash_including(
              type: 'payroll_reminder',
              frequency: 'bi_weekly'
            )
          )

        described_class.new.perform
      end
    end
  end

  describe '#calculate_next_payroll_date' do
    let(:job) { described_class.new }
    let(:config) { create(:payroll_config, company: company, start_date: Date.new(2023, 1, 15)) }

    it 'calculates bi-weekly payroll date' do
      config.frequency = 'bi_weekly'
      allow(Date).to receive(:current).and_return(Date.new(2023, 2, 1))
      result = job.send(:calculate_next_payroll_date, config)
      expect(result).to eq(Date.new(2023, 2, 12))
    end

    it 'calculates monthly payroll date' do
      config.frequency = 'monthly'
      allow(Date).to receive(:current).and_return(Date.new(2023, 2, 1))
      result = job.send(:calculate_next_payroll_date, config)
      expect(result).to eq(Date.new(2023, 3, 15))
    end

    it 'uses default weekly calculation for unknown frequency' do
      config.frequency = 'unknown'
      allow(Date).to receive(:current).and_return(Date.new(2023, 2, 1))
      result = job.send(:calculate_next_payroll_date, config)
      expect(result).to eq(Date.new(2023, 2, 8))
    end
  end
end
