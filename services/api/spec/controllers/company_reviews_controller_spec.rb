require 'rails_helper'

RSpec.describe CompanyReviewsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:super_admin) { create(:user_profile, super_admin: true) }
  let(:company) { create(:company) }
  let(:company_review) { create(:company_review, :submitted, company: company) }

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    allow(controller).to receive_messages(authenticate_user: true, set_company_context: true)
  end

  describe '#index' do
    let!(:submitted_review) { create(:company_review, :submitted) }
    let!(:approved_review) { create(:company_review, :approved) }

    context SUPER_ADMIN_CONTEXT do
      before do
        allow(Current).to receive(:user_profile).and_return(super_admin)
        allow_any_instance_of(CompanyReviewPolicy).to receive(:index?).and_return(true)
      end

      it 'uses policy_scope and authorizes' do
        expect(controller).to receive(:policy_scope).with(CompanyReview.includes(:company,
                                                                                 :reviewed_by)).and_call_original
        expect(controller).to receive(:authorize).with(CompanyReview).and_call_original

        get :index
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@company_reviews)).to include(submitted_review)
        expect(controller.instance_variable_get(:@company_reviews)).to include(approved_review)
      end
    end

    context NON_SUPER_ADMIN_CONTEXT do
      it DENIES_ACCESS do
        get :index
        expect(response).to have_http_status(:forbidden)
      end
    end
  end

  describe '#show' do
    context SUPER_ADMIN_CONTEXT do
      before do
        allow(Current).to receive(:user_profile).and_return(super_admin)
        allow_any_instance_of(CompanyReviewPolicy).to receive(:show?).and_return(true)
      end

      it 'authorizes company review' do
        expect(controller).to receive(:authorize).with(company_review).and_call_original

        get :show, params: { id: company_review.id }
        expect(response).to have_http_status(:ok)
      end
    end

    context NON_SUPER_ADMIN_CONTEXT do
      it DENIES_ACCESS do
        get :show, params: { id: company_review.id }
        expect(response).to have_http_status(:forbidden)
      end
    end
  end

  describe '#update' do
    let(:valid_params) { { id: company_review.id, company_review: { review_notes: 'Updated notes' } } }

    context SUPER_ADMIN_CONTEXT do
      before do
        allow(Current).to receive(:user_profile).and_return(super_admin)
        allow_any_instance_of(CompanyReviewPolicy).to receive(:update?).and_return(true)
      end

      it 'authorizes, updates and renders show on success' do
        expect(controller).to receive(:authorize).with(company_review).and_call_original

        put :update, params: valid_params
        expect(response).to have_http_status(:ok)
        expect(company_review.reload.review_notes).to eq('Updated notes')
      end

      it 'sets errors and renders error when update fails' do
        expect(controller).to receive(:authorize).with(company_review).and_call_original
        allow_any_instance_of(CompanyReview).to receive(:update).and_return(false)
        allow_any_instance_of(CompanyReview).to receive(:errors).and_return(double(full_messages: ['Error message']))

        put :update, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(controller.instance_variable_get(:@errors)).to eq(['Error message'])
      end
    end

    context NON_SUPER_ADMIN_CONTEXT do
      it DENIES_ACCESS do
        put :update, params: valid_params
        expect(response).to have_http_status(:forbidden)
      end
    end
  end

  describe '#start_review' do
    let(:valid_params) { { id: company_review.id } }

    context SUPER_ADMIN_CONTEXT do
      before do
        allow(Current).to receive(:user_profile).and_return(super_admin)
        allow_any_instance_of(CompanyReviewPolicy).to receive(:start_review?).and_return(true)
      end

      context 'when company review is submitted' do
        it 'starts review successfully' do
          expect(controller).to receive(:authorize).with(company_review).and_call_original

          patch :start_review, params: valid_params

          expect(response).to have_http_status(:ok)
          company_review.reload
          expect(company_review.status).to eq('in_review')
          expect(company_review.reviewed_by).to eq(super_admin)
          expect(company_review.reviewed_at).to be_present
        end
      end

      context 'when company review is not submitted' do
        let(:approved_review) { create(:company_review, :approved, company: company) }

        it RETURNS_ERROR do
          expect(controller).to receive(:authorize).with(approved_review).and_call_original
          patch :start_review, params: { id: approved_review.id }
          expect(response).to have_http_status(:unprocessable_content)
        end
      end
    end

    context NON_SUPER_ADMIN_CONTEXT do
      it DENIES_ACCESS do
        patch :start_review, params: valid_params
        expect(response).to have_http_status(:forbidden)
      end
    end
  end

  describe '#approve' do
    let(:valid_params) { { id: company_review.id, company_review: { review_notes: 'Approved' } } }

    context SUPER_ADMIN_CONTEXT do
      before do
        allow(Current).to receive(:user_profile).and_return(super_admin)
        allow_any_instance_of(CompanyReviewPolicy).to receive(:approve?).and_return(true)
      end

      context 'when company review is in_review' do
        let(:in_review_company_review) do
          create(:company_review, :in_review, company: company, reviewed_by: super_admin)
        end

        it 'approves company review successfully' do
          expect(controller).to receive(:authorize).with(in_review_company_review).and_call_original
          allow_any_instance_of(Company).to receive(:valid?).with(:approval).and_return(true)
          allow(CompanyApprovalJob).to receive(:perform_later)

          post :approve, params: { id: in_review_company_review.id, company_review: { review_notes: 'Approved' } }

          expect(response).to have_http_status(:ok)
          in_review_company_review.reload
          expect(in_review_company_review.status).to eq('approved')
          expect(in_review_company_review.reviewed_by).to eq(super_admin)
          expect(in_review_company_review.reviewed_at).to be_present
        end

        it 'returns error when company is invalid for approval' do
          expect(controller).to receive(:authorize).with(in_review_company_review).and_call_original
          allow_any_instance_of(Company).to receive(:valid?).with(:approval).and_return(false)
          allow_any_instance_of(Company).to receive(:errors).and_return(double(full_messages: ['Company invalid']))

          post :approve, params: { id: in_review_company_review.id, company_review: { review_notes: 'Approved' } }
          expect(response).to have_http_status(:unprocessable_content)
        end
      end

      context 'when company review is not in_review' do
        let(:approved_review) { create(:company_review, :approved, company: company) }

        it RETURNS_ERROR do
          expect(controller).to receive(:authorize).with(approved_review).and_call_original
          post :approve, params: { id: approved_review.id, company_review: { review_notes: 'Test' } }
          expect(response).to have_http_status(:unprocessable_content)
        end
      end
    end

    context NON_SUPER_ADMIN_CONTEXT do
      it DENIES_ACCESS do
        post :approve, params: valid_params
        expect(response).to have_http_status(:forbidden)
      end
    end
  end

  describe '#request_changes' do
    let(:valid_params) { { id: company_review.id, company_review: { review_notes: CHANGES_NEEDED } } }

    context SUPER_ADMIN_CONTEXT do
      before do
        allow(Current).to receive(:user_profile).and_return(super_admin)
        allow_any_instance_of(CompanyReviewPolicy).to receive(:request_changes?).and_return(true)
      end

      context 'when company review is in_review' do
        let(:in_review_company_review) do
          create(:company_review, :in_review, company: company, reviewed_by: super_admin)
        end

        it 'authorizes, updates status and renders show on requesting changes' do
          expect(controller).to receive(:authorize).with(in_review_company_review).and_call_original

          patch :request_changes,
                params: { id: in_review_company_review.id, company_review: { review_notes: CHANGES_NEEDED } }

          expect(response).to have_http_status(:ok)
          in_review_company_review.reload
          expect(in_review_company_review.status).to eq('changes_requested')
          expect(in_review_company_review.reviewed_by).to eq(super_admin)
          expect(in_review_company_review.review_notes).to eq(CHANGES_NEEDED)
          expect(in_review_company_review.reviewed_at).to be_present
        end
      end

      context 'when company review is not in_review' do
        let(:approved_review) { create(:company_review, :approved, company: company) }

        it RETURNS_ERROR do
          expect(controller).to receive(:authorize).with(approved_review).and_call_original
          patch :request_changes, params: { id: approved_review.id, company_review: { review_notes: 'Test' } }
          expect(response).to have_http_status(:unprocessable_content)
        end
      end
    end

    context NON_SUPER_ADMIN_CONTEXT do
      it DENIES_ACCESS do
        patch :request_changes, params: valid_params
        expect(response).to have_http_status(:forbidden)
      end
    end
  end

  describe 'private methods' do
    describe '#set_company_review' do
      context 'when company review exists' do
        before do
          allow(Current).to receive(:user_profile).and_return(super_admin)
          allow_any_instance_of(CompanyReviewPolicy).to receive(:show?).and_return(true)
        end

        it 'sets the company review' do
          expect(controller).to receive(:authorize).with(company_review).and_call_original
          get :show, params: { id: company_review.id }
          expect(controller.instance_variable_get(:@company_review)).to eq(company_review)
        end
      end

      context 'when company review does not exist' do
        before do
          allow(Current).to receive(:user_profile).and_return(super_admin)
          allow_any_instance_of(CompanyReviewPolicy).to receive(:show?).and_return(true)
        end

        it 'returns not found status' do
          get :show, params: { id: 999_999 }
          expect(response).to have_http_status(:not_found)
        end
      end
    end

    describe '#company_review_params' do
      before do
        allow(Current).to receive(:user_profile).and_return(super_admin)
        allow_any_instance_of(CompanyReviewPolicy).to receive(:update?).and_return(true)
      end

      it 'permits only review_notes parameter' do
        expect(controller).to receive(:authorize).with(company_review).and_call_original
        params = { id: company_review.id, company_review: { review_notes: 'Test', status: 'approved' } }
        put :update, params: params
        company_review.reload
        # Only review_notes should be updated, status should remain unchanged
        expect(company_review.review_notes).to eq('Test')
        expect(company_review.status).to eq('submitted')
      end
    end
  end
end
