require 'rails_helper'

RSpec.describe PayeeOnboardingJob, type: :job do
  let(:company) { create(:company) }
  let(:user_profile) { create(:user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company) }
  let(:external_company_member) { create(:external_company_member, company: company) }

  let(:payee_employee) { create(:payee, :employee, payable: company_member) }
  let(:payee_loanout) { create(:payee, :loanout, payable: external_company_member) }

  let(:cognito_service) { instance_double(CognitoService, invite_user: nil, user_exists?: false) }

  before do
    allow(Rails.application.config).to receive(:cognito).and_return(cognito_service)

    allow_any_instance_of(Payee).to receive(:onboarding_complete?).and_return(true)

    allow(Rails.logger).to receive(:error)
    allow(Rails.logger).to receive(:info)
  end

  describe '#perform' do
    context 'positive cases' do
      it 'sets payee to onboarded if onboarding is complete' do
        payee_employee.update(onboarded: false)
        described_class.perform_now(payee_employee.id)
        expect(payee_employee.reload.onboarded).to be true
      end

      it 'updates company status to onboarded if company is approved and not already onboarded' do
        company.update(approved: true, onboarded: false)
        allow_any_instance_of(Company).to receive(:timeline_onboarded?).and_return(true)
        described_class.perform_now(payee_employee.id)
        expect(company.reload.onboarded).to be true
      end

      context 'when create_cognito_user is disabled' do
        it 'does not attempt to create a cognito user' do
          expect_any_instance_of(described_class).not_to receive(:create_cognito_user)
          described_class.perform_now(payee_employee.id)
        end
      end
    end

    context 'negative cases' do
      it 'does not set payee to onboarded if onboarding is not complete' do
        allow_any_instance_of(Payee).to receive(:onboarding_complete?).and_return(false)
        payee_employee.update(onboarded: false)
        described_class.perform_now(payee_employee.id)
        expect(payee_employee.reload.onboarded).to be false
      end

      it 'does not update company status if company is not approved' do
        company.update(approved: false, onboarded: false)
        described_class.perform_now(payee_employee.id)
        expect(company.reload.onboarded).to be false
      end

      it 'does not update company status if company is already onboarded' do
        company.update(approved: true, onboarded: true)
        described_class.perform_now(payee_employee.id)
        expect(company.reload.onboarded).to be true
      end

      it 'logs an error if payee is not found' do
        expect do
          described_class.perform_now(999_999)
        end.to raise_error(ActiveRecord::RecordNotFound)
      end

      it 'handles payee.payable being nil gracefully' do
        payee_employee.update(payable: nil)
        expect { described_class.perform_now(payee_employee.id) }.not_to raise_error
        expect(payee_employee.reload.onboarded).to be true
        expect(Rails.logger).not_to have_received(:error)
      end

      it 'handles payee.payable.company being nil gracefully' do
        allow(payee_employee.payable).to receive(:company).and_return(nil)
        expect { described_class.perform_now(payee_employee.id) }.not_to raise_error
        expect(payee_employee.reload.onboarded).to be true
        expect(Rails.logger).not_to have_received(:error)
      end
    end
  end

  describe 'private methods' do
    let(:job_instance) { described_class.new }

    describe '#update_company_status' do
      it 'sets company to onboarded if approved and not already onboarded' do
        company.update(approved: true, onboarded: false)
        allow_any_instance_of(Company).to receive(:timeline_onboarded?).and_return(true)
        job_instance.send(:update_company_status, payee_employee)
        expect(company.reload.onboarded).to be true
      end

      it 'does not set company to onboarded if not approved' do
        company.update(approved: false, onboarded: false)
        job_instance.send(:update_company_status, payee_employee)
        expect(company.reload.onboarded).to be false
      end

      it 'does not set company to onboarded if already onboarded' do
        company.update(approved: true, onboarded: true)
        job_instance.send(:update_company_status, payee_employee)
        expect(company.reload.onboarded).to be true
      end

      it 'does nothing if payee.payable is nil' do
        payee_employee.update(payable: nil)
        expect { job_instance.send(:update_company_status, payee_employee) }.not_to raise_error
        expect(company.reload.onboarded).to be false
      end

      it 'does nothing if payee.payable.company is nil' do
        allow(payee_employee.payable).to receive(:company).and_return(nil)
        expect { job_instance.send(:update_company_status, payee_employee) }.not_to raise_error
        expect(company.reload.onboarded).to be false
      end
    end

    describe '#create_cognito_user' do
      context 'for CompanyMember' do
        it 'calls cognito.invite_user with correct attributes' do
          expect(cognito_service).to receive(:invite_user).with(
            payee_employee.payable.profile.email,
            { given_name: payee_employee.payable.profile.first_name,
              family_name: payee_employee.payable.profile.last_name, email: payee_employee.payable.profile.email }
          )
          job_instance.send(:create_cognito_user, payee_employee)
        end

        it 'raises error if user_email is nil' do
          allow(job_instance).to receive(:user_email).with(payee_employee).and_return(nil)
          expect do
            job_instance.send(:create_cognito_user,
                              payee_employee)
          end.to raise_error("No email found for payee #{payee_employee.id}")
        end
      end

      context 'for ExternalCompanyMember (Loanout)' do
        it 'calls cognito.invite_user with correct attributes' do
          expect(cognito_service).to receive(:invite_user).with(
            payee_loanout.payable.business_profile.email,
            { given_name: payee_loanout.payable.business_profile.company_name,
              family_name: payee_loanout.payable.business_profile.company_name, email: payee_loanout.payable.business_profile.email }
          )
          job_instance.send(:create_cognito_user, payee_loanout)
        end
      end
    end

    describe '#user_email' do
      it 'returns email for CompanyMember' do
        expect(job_instance.send(:user_email, payee_employee)).to eq(payee_employee.payable.profile.email)
      end

      it 'returns email for ExternalCompanyMember' do
        expect(job_instance.send(:user_email, payee_loanout)).to eq(payee_loanout.payable.business_profile.email)
      end

      it 'returns nil for unknown payable type' do
        unknown_payee = double('payee', payable: double('UnknownPayable'))
        expect(job_instance.send(:user_email, unknown_payee)).to be_nil
      end
    end

    describe '#user_attributes' do
      it 'returns correct attributes for CompanyMember' do
        attrs = job_instance.send(:user_attributes, payee_employee)
        expect(attrs[:email]).to eq(payee_employee.payable.profile.email)
        expect(attrs[:given_name]).to eq(payee_employee.payable.profile.first_name)
        expect(attrs[:family_name]).to eq(payee_employee.payable.profile.last_name)
      end

      it 'returns correct attributes for ExternalCompanyMember' do
        attrs = job_instance.send(:user_attributes, payee_loanout)
        expect(attrs[:email]).to eq(payee_loanout.payable.business_profile.email)
        expect(attrs[:given_name]).to eq(payee_loanout.payable.business_profile.company_name)
        expect(attrs[:family_name]).to eq(payee_loanout.payable.business_profile.company_name)
      end
    end
  end
end
