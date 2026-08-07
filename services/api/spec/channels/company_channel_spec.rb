require 'rails_helper'

RSpec.describe CompanyChannel, type: :channel do
  let(:user) { instance_double(User) }
  let(:companies) { instance_double(ActiveRecord::Relation) }

  before do
    stub_connection current_user: user
  end

  describe '#subscribed' do
    context 'when user is authorized for company' do
      before do
        allow(user).to receive(:companies).and_return(companies)
        allow(companies).to receive(:exists?).with(id: '123').and_return(true)
        allow(Rails.logger).to receive(:info)
      end

      it 'subscribes to company stream' do
        subscribe(company_id: '123')
        expect(subscription).to be_confirmed
        expect(subscription).to have_stream_from('company_123')
      end

      it 'logs subscription' do
        allow(Rails.logger).to receive(:info)
        subscribe(company_id: '123')
        expect(Rails.logger).to have_received(:info).with('User subscribed to company_123 notifications')
      end
    end

    context 'when user is not authorized' do
      before do
        allow(user).to receive(:companies).and_return(companies)
        allow(companies).to receive(:exists?).with(id: '123').and_return(false)
      end

      it 'rejects subscription' do
        subscribe(company_id: '123')
        expect(subscription).to be_rejected
      end
    end

    context 'when no company_id provided' do
      it 'rejects subscription' do
        subscribe
        expect(subscription).to be_rejected
      end
    end
  end

  describe '#unsubscribed' do
    it 'logs unsubscription' do
      allow(user).to receive(:companies).and_return(companies)
      allow(companies).to receive(:exists?).with(id: '123').and_return(true)
      allow(Rails.logger).to receive(:info)
      subscribe(company_id: '123')
      subscription.unsubscribed
      expect(Rails.logger).to have_received(:info).with('User unsubscribed from company notifications')
    end
  end
end
