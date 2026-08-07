require 'rails_helper'

RSpec.describe TimelineController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_review) { create(:company_review, company: company) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)
    allow(controller).to receive(:set_company_context)
  end

  describe '#payroll_setup' do
    it 'authorizes timeline access and sets steps' do
      expect(controller).to receive(:authorize).with(:timeline, :show?)
      allow(controller).to receive(:render)
      controller.instance_variable_set(:@company, company)

      controller.payroll_setup

      steps = controller.instance_variable_get(:@steps)
      expect(steps).to be_an(Array)
      expect(steps.length).to eq(4)
    end

    it 'sets steps with correct structure' do
      allow(controller).to receive(:authorize)
      allow(controller).to receive(:render)
      controller.instance_variable_set(:@company, company)

      controller.payroll_setup

      steps = controller.instance_variable_get(:@steps)
      expect(steps[0][:title]).to eq('Re-review Onboarding progress')
      expect(steps[1][:title]).to eq('Review and finalize payroll')
      expect(steps[2][:title]).to eq('Submit payroll')
      expect(steps[3][:title]).to eq('Payments arrive')
    end

    context 'when onboarding is complete' do
      before do
        allow(company).to receive(:all_tables_complete?).and_return(true)
        allow(controller).to receive(:authorize)
        allow(controller).to receive(:render)
        controller.instance_variable_set(:@company, company)
      end

      it 'sets onboarding status to completed' do
        controller.payroll_setup

        steps = controller.instance_variable_get(:@steps)
        expect(steps[0][:status]).to eq('completed')
      end
    end

    context 'when onboarding is incomplete' do
      before do
        allow(company).to receive(:all_tables_complete?).and_return(false)
        allow(controller).to receive(:authorize)
        allow(controller).to receive(:render)
        controller.instance_variable_set(:@company, company)
      end

      it 'sets onboarding status to in-progress' do
        controller.payroll_setup

        steps = controller.instance_variable_get(:@steps)
        expect(steps[0][:status]).to eq(IN_PROGRESS_STATUS)
      end
    end

    context 'when company review is approved' do
      before do
        allow(company).to receive(:all_tables_complete?).and_return(true)
        allow(company).to receive_message_chain(:company_review, :status).and_return('approved')
        allow(controller).to receive(:authorize)
        allow(controller).to receive(:render)
        controller.instance_variable_set(:@company, company)
      end

      it 'sets payroll review status to completed' do
        controller.payroll_setup

        steps = controller.instance_variable_get(:@steps)
        expect(steps[1][:status]).to eq('completed')
      end
    end

    context 'when onboarding complete but review not approved' do
      before do
        allow(company).to receive(:all_tables_complete?).and_return(true)
        allow(company).to receive_message_chain(:company_review, :status).and_return('pending')
        allow(controller).to receive(:authorize)
        allow(controller).to receive(:render)
        controller.instance_variable_set(:@company, company)
      end

      it 'sets payroll review status to in-progress' do
        controller.payroll_setup

        steps = controller.instance_variable_get(:@steps)
        expect(steps[1][:status]).to eq(IN_PROGRESS_STATUS)
      end
    end

    it 'includes due dates for applicable steps' do
      allow(controller).to receive(:authorize)
      allow(controller).to receive(:render)
      controller.instance_variable_set(:@company, company)

      controller.payroll_setup

      steps = controller.instance_variable_get(:@steps)
      expect(steps[1][:due_date]).to be_present
      expect(steps[2][:due_date]).to be_present
      expect(steps[3][:due_date]).to be_present
    end

    it 'includes action labels for applicable steps' do
      allow(controller).to receive(:authorize)
      allow(controller).to receive(:render)
      controller.instance_variable_set(:@company, company)

      controller.payroll_setup

      steps = controller.instance_variable_get(:@steps)
      expect(steps[1][:action_label]).to be_present
      expect(steps[2][:action_label]).to eq('Submit')
    end
  end

  describe 'private methods' do
    describe '#onboarding_status' do
      context 'when all tables complete' do
        it 'returns completed' do
          allow(company).to receive(:all_tables_complete?).and_return(true)
          controller.instance_variable_set(:@company, company)

          result = controller.send(:onboarding_status)

          expect(result).to eq('completed')
        end
      end

      context 'when tables incomplete' do
        it 'returns in-progress' do
          allow(company).to receive(:all_tables_complete?).and_return(false)
          controller.instance_variable_set(:@company, company)

          result = controller.send(:onboarding_status)

          expect(result).to eq(IN_PROGRESS_STATUS)
        end
      end
    end

    describe '#payroll_review_status' do
      before do
        controller.instance_variable_set(:@company, company)
      end

      context 'when onboarding incomplete' do
        it RETURNS_PENDING do
          allow(company).to receive(:all_tables_complete?).and_return(false)

          result = controller.send(:payroll_review_status)

          expect(result).to eq('pending')
        end
      end

      context 'when onboarding complete and review approved' do
        it 'returns completed' do
          allow(company).to receive(:all_tables_complete?).and_return(true)
          allow(company).to receive_message_chain(:company_review, :status).and_return('approved')

          result = controller.send(:payroll_review_status)

          expect(result).to eq('completed')
        end
      end

      context 'when onboarding complete but review not approved' do
        it 'returns in-progress' do
          allow(company).to receive(:all_tables_complete?).and_return(true)
          allow(company).to receive_message_chain(:company_review, :status).and_return('pending')

          result = controller.send(:payroll_review_status)

          expect(result).to eq(IN_PROGRESS_STATUS)
        end
      end
    end

    describe '#payroll_submit_status' do
      before do
        controller.instance_variable_set(:@company, company)
      end

      context 'when payroll review not completed' do
        it RETURNS_PENDING do
          allow(controller).to receive(:payroll_review_status).and_return(IN_PROGRESS_STATUS)

          result = controller.send(:payroll_submit_status)

          expect(result).to eq('pending')
        end
      end

      context 'when payroll review completed' do
        it RETURNS_PENDING do
          allow(controller).to receive(:payroll_review_status).and_return('completed')

          result = controller.send(:payroll_submit_status)

          expect(result).to eq('pending')
        end
      end
    end

    describe '#payment_status' do
      before do
        controller.instance_variable_set(:@company, company)
      end

      context 'when payroll submit not completed' do
        it RETURNS_PENDING do
          allow(controller).to receive(:payroll_submit_status).and_return('pending')

          result = controller.send(:payment_status)

          expect(result).to eq('pending')
        end
      end

      context 'when payroll submit completed' do
        it RETURNS_PENDING do
          allow(controller).to receive(:payroll_submit_status).and_return('completed')

          result = controller.send(:payment_status)

          expect(result).to eq('pending')
        end
      end
    end

    describe '#calculate_due_date' do
      it 'returns formatted date string' do
        result = controller.send(:calculate_due_date, 5)

        expected_date = 5.days.from_now.strftime('%b %d')
        expect(result).to eq(expected_date)
      end
    end
  end
end
