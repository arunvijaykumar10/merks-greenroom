class CompanyReviewsController < ApplicationController
  include SecureParams

  before_action :set_company_review, only: %i[show update start_review approve request_changes]

  def index
    @company_reviews = policy_scope(CompanyReview.includes(:company, :reviewed_by))
    authorize CompanyReview
    render :index
  end

  def show
    authorize @company_review
    render :show
  end

  def update
    authorize @company_review
    if @company_review.update(company_review_params)
      render :show
    else
      render json: { error: 'Failed to update company review' }, status: :unprocessable_content
    end
  end

  def start_review
    authorize @company_review

    unless @company_review.status == 'submitted'
      render json: { error: 'Invalid status for review' }, status: :unprocessable_content
      return
    end

    @company_review.start_review!(reviewed_by: Current.user_profile)
    render :show
  end

  def approve
    authorize @company_review

    unless @company_review.status == 'in_review'
      render json: { error: 'Invalid status for approval' }, status: :unprocessable_content
      return
    end

    unless @company_review.company.valid?(:approval)
      render json: { error: 'Company validation failed' }, status: :unprocessable_content
      return
    end

    @company_review.approve!(reviewed_by: Current.user_profile)

    render :show
  end

  def request_changes
    authorize @company_review

    unless @company_review.status == 'in_review'
      render json: { error: 'Invalid status for requesting changes' }, status: :unprocessable_content
      return
    end

    @company_review.request_changes!(reviewed_by: Current.user_profile, notes: company_review_params[:review_notes])
    render :show
  end

  private

  def set_company_review
    id = validate_and_convert_id(:id)
    return unless id

    @company_review = CompanyReview.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def company_review_params
    params.expect(company_review: [:review_notes])
  end
end
