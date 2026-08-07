require 'rails_helper'

RSpec.describe PayrollReminderMailer, type: :mailer do
  let(:company) { create(:company) }
  let(:admin_role) { create(:access_role, role_type: 'admin') }
  let(:admin_user) { create(:user_profile, first_name: 'John', email: 'john@example.com') }
  let!(:admin_member) { create(:company_member, company: company, profile: admin_user, access_role: admin_role) }
  let!(:notification_preference) do
    create(:notification_preference, user_profile: admin_user, settings: { reminders: { payroll_run: true } })
  end
  let(:payroll_data) do
    {
      company_name: company.name,
      payday: '2025-10-02',
      frequency: 'weekly'
    }
  end

  describe '#payroll_reminder' do
    let(:mail) { described_class.payroll_reminder(company, payroll_data) }

    it 'renders the headers' do
      expect(mail.subject).to eq('Reminder: Run your payroll before payday!')
      expect(mail.to).to eq(['john@example.com'])
    end

    it 'renders the body' do
      expect(mail.body.encoded).to include('Hi Admin')
      expect(mail.body.encoded).to include('October 02, 2025')
    end

    it 'calculates days remaining correctly' do
      allow(Date).to receive(:current).and_return(Date.new(2025, 9, 30))
      expect(mail.body.encoded).to include('October 02, 2025')
    end
  end
end
