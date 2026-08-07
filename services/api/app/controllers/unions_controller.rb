class UnionsController < ApplicationController
  include SecureParams

  before_action :set_union, only: [:show]

  def index
    @unions = policy_scope(Union).includes(:union_rule_versions)
    authorize Union
  end

  def show
    authorize @union
    @available_agreement_types = @union.union_rule_versions.active.distinct.pluck(:agreement_type)
    @available_levels_by_agreement = @union.union_rule_versions.active
                                           .where.not(level: nil)
                                           .pluck(:agreement_type, :level)
                                           .uniq
                                           .group_by(&:first)
                                           .transform_values { |pairs| pairs.map(&:last).uniq }
  end

  private

  def set_union
    id = validate_and_convert_id(:id)
    return unless id

    @union = policy_scope(Union).find(id)
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Union not found' }, status: :not_found
  end
end
