class WorkLocationsController < ApplicationController
  include SecureParams

  def index
    authorize WorkLocation
    @work_locations = policy_scope(WorkLocation).includes(:address).kept
    render :index
  end

  def show
    id = validate_and_convert_id(:id)
    return unless id

    @work_location = WorkLocation.find(id)
    authorize @work_location
    render :show
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def update
    work_location_id = validate_and_convert_id(:work_location_id)
    return unless work_location_id

    payee_id = validate_and_convert_id(:id)
    return unless payee_id

    @work_location = WorkLocation.find(work_location_id)
    @payee = Payee.find(payee_id)

    authorize @payee

    if @payee.update(payee_params)
      @payee.reload
      @engagement = @payee.internal_payee_engagement if @payee.employee? || @payee.loanout?
      render 'payees/show'
    else
      render json: { error: 'Failed to update payee' }, status: :unprocessable_content
    end
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  private

  def payee_params
    params.expect(payee: [:work_location_id])
  end
end
