require 'rails_helper'

RSpec.describe NotificationsChannel, type: :channel do
  let(:user_profile) { create(:user_profile) }
  let(:company) { create(:company) }
  let(:admin_role) { create(:access_role, role_type: 'admin') }
  let(:employee_role) { create(:access_role, role_type: 'employee') }

  before do
    stub_connection current_user: user_profile
  end

  describe '#subscribed' do
    context 'when user is super admin' do
      before { user_profile.update(super_admin: true) }

      it 'subscribes to general and super admin notifications' do
        subscribe
        expect(subscription).to be_confirmed
        expect(subscription).to have_stream_from('notifications')
        expect(subscription).to have_stream_from('notifications_super_admin')
        expect(subscription).to have_stream_from("notifications_user_#{user_profile.id}")
      end
    end

    context 'when user is company member' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'subscribes to company-specific notifications' do
        subscribe
        expect(subscription).to be_confirmed
        expect(subscription).to have_stream_from('notifications')
        expect(subscription).to have_stream_from("notifications_company_#{company.id}_admin")
        expect(subscription).to have_stream_from("notifications_user_#{user_profile.id}")
      end
    end

    context 'when user is employee' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: employee_role)
      end

      it 'subscribes to employee notifications' do
        subscribe
        expect(subscription).to be_confirmed
        expect(subscription).to have_stream_from("notifications_company_#{company.id}_employee")
      end
    end
  end

  describe '#unsubscribed' do
    it 'unsubscribes successfully' do
      subscribe
      expect(subscription).to be_confirmed
      unsubscribe
      expect(subscription.streams).to be_empty
    end
  end
end
