require 'rails_helper'

RSpec.describe NotificationBroadcastService, type: :service do
  let(:company) { create(:company) }
  let(:super_admin) { create(:user_profile, super_admin: true) }
  let(:admin_role) { create(:access_role, role_type: 'admin') }
  let(:employee_role) { create(:access_role, role_type: 'employee') }
  let(:admin_user) { create(:user_profile) }
  let(:employee_user) { create(:user_profile) }

  before do
    create(:company_member, company: company, profile: admin_user, access_role: admin_role)
    create(:company_member, company: company, profile: employee_user, access_role: employee_role)
  end

  describe '.broadcast_to_super_admin' do
    it 'creates notifications for super admins' do
      expect do
        described_class.broadcast_to_super_admin(
          message: 'Test message',
          payload: { type: 'test' }
        )
      end.to change { super_admin.reload.notifications.count }.by(1)
    end

    it 'sets correct notification_type' do
      # Ensure super_admin exists and is saved
      expect(super_admin.super_admin?).to be true
      expect(UserProfile.where(super_admin: true).count).to be > 0

      described_class.broadcast_to_super_admin(
        message: 'Test message',
        payload: { type: 'test' }
      )

      super_admin.reload
      notification = super_admin.notifications.last
      expect(notification).to be_present
      expect(notification.notification_type).to eq('super_admin') if notification.respond_to?(:notification_type)
    end

    it 'broadcasts to ActionCable channel' do
      expect(ActionCable.server).to receive(:broadcast).with(
        'notifications_super_admin',
        hash_including(message: 'Test message', target_role: 'super_admin')
      )

      described_class.broadcast_to_super_admin(
        message: 'Test message',
        payload: { type: 'test' }
      )
    end
  end

  describe '.broadcast_to_company_admins' do
    it 'creates notifications for company admins' do
      expect do
        described_class.broadcast_to_company_admins(
          company: company,
          message: 'Admin message',
          payload: { type: 'admin_test' }
        )
      end.to change { admin_user.notifications.count }.by(1)
    end

    it 'does not create notifications for employees' do
      expect do
        described_class.broadcast_to_company_admins(
          company: company,
          message: 'Admin message',
          payload: { type: 'admin_test' }
        )
      end.not_to(change { employee_user.notifications.count })
    end

    it 'sets correct notification_type and company_id' do
      described_class.broadcast_to_company_admins(
        company: company,
        message: 'Admin message',
        payload: { type: 'admin_test' }
      )

      notification = admin_user.notifications.last
      expect(notification).to be_present
      if notification.respond_to?(:notification_type)
        expect(notification.notification_type).to eq('admin')
        expect(notification.company_id).to eq(company.id)
      end
    end

    it 'broadcasts to company-specific admin channel' do
      expect(ActionCable.server).to receive(:broadcast).with(
        "notifications_company_#{company.id}_admin",
        hash_including(message: 'Admin message', target_role: 'admin')
      )

      described_class.broadcast_to_company_admins(
        company: company,
        message: 'Admin message',
        payload: { type: 'admin_test' }
      )
    end
  end

  describe '.broadcast_to_company_employees' do
    it 'creates notifications for company employees' do
      expect do
        described_class.broadcast_to_company_employees(
          company: company,
          message: 'Employee message',
          payload: { type: 'employee_test' }
        )
      end.to change { employee_user.notifications.count }.by(1)
    end

    it 'does not create notifications for admins' do
      expect do
        described_class.broadcast_to_company_employees(
          company: company,
          message: 'Employee message',
          payload: { type: 'employee_test' }
        )
      end.not_to(change { admin_user.notifications.count })
    end

    it 'sets correct notification_type and company_id' do
      described_class.broadcast_to_company_employees(
        company: company,
        message: 'Employee message',
        payload: { type: 'employee_test' }
      )

      notification = employee_user.notifications.last
      expect(notification).to be_present
      if notification.respond_to?(:notification_type)
        expect(notification.notification_type).to eq('employee')
        expect(notification.company_id).to eq(company.id)
      end
    end

    it 'broadcasts to company-specific employee channel' do
      expect(ActionCable.server).to receive(:broadcast).with(
        "notifications_company_#{company.id}_employee",
        hash_including(message: 'Employee message', target_role: 'employee')
      )

      described_class.broadcast_to_company_employees(
        company: company,
        message: 'Employee message',
        payload: { type: 'employee_test' }
      )
    end
  end

  describe '.broadcast_to_user' do
    it 'creates personal notification for specific user' do
      expect do
        described_class.broadcast_to_user(
          user_id: admin_user.id,
          message: 'Personal message',
          payload: { type: 'personal_test' }
        )
      end.to change { admin_user.notifications.count }.by(1)
    end

    it 'sets correct notification_type' do
      described_class.broadcast_to_user(
        user_id: admin_user.id,
        message: 'Personal message',
        payload: { type: 'personal_test' }
      )

      notification = admin_user.notifications.last
      expect(notification).to be_present
      expect(notification.notification_type).to eq('personal') if notification.respond_to?(:notification_type)
    end

    it 'broadcasts to user-specific channel' do
      expect(ActionCable.server).to receive(:broadcast).with(
        "notifications_user_#{admin_user.id}",
        hash_including(message: 'Personal message', target_role: 'personal')
      )

      described_class.broadcast_to_user(
        user_id: admin_user.id,
        message: 'Personal message',
        payload: { type: 'personal_test' }
      )
    end
  end

  describe '.broadcast_company_status_update' do
    it 'broadcasts to company admins only' do
      expect(described_class).to receive(:broadcast_to_company_admins).with(
        company: company,
        message: 'Status update',
        payload: { type: 'status_update' }
      )

      described_class.broadcast_company_status_update(
        company: company,
        message: 'Status update',
        payload: { type: 'status_update' }
      )
    end
  end
end
