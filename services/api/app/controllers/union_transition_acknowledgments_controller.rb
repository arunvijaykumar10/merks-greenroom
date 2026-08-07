class UnionTransitionAcknowledgmentsController < ApplicationController
  before_action :set_company

  def index
    authorize UnionTransitionAcknowledgment
    @acknowledgments = @company.union_transition_acknowledgments.includes(:payee, :acknowledged_by)
    render json: @acknowledgments
  end

  def acknowledge
    authorize UnionTransitionAcknowledgment
    @acknowledgment = @company.union_transition_acknowledgments.find(params[:id])
    @acknowledgment.acknowledge!(Current.user_profile, params[:acknowledgment_type])

    render json: @acknowledgment
  end

  private

  def set_company
    @company = policy_scope(Company).find(params[:company_id])
  end
end
