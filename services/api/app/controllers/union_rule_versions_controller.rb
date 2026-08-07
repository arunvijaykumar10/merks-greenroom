class UnionRuleVersionsController < ApplicationController
  include SecureParams

  before_action :set_union_rule_version, only: %i[show update destroy]

  def index
    @union_rule_versions = policy_scope(UnionRuleVersion)
    @union_rule_versions = @union_rule_versions.where(union_association_id: params[:union_id]) if params[:union_id].present?
    @union_rule_versions = @union_rule_versions.where(access_role_id: params[:access_role_id]) if params[:access_role_id].present?

    render json: @union_rule_versions
  end

  def show
    authorize @union_rule_version
    render json: @union_rule_version
  end

  def create
    @union_rule_version = UnionRuleVersion.new(union_rule_version_params)
    authorize @union_rule_version

    if @union_rule_version.save
      render json: @union_rule_version, status: :created
    else
      render json: { errors: @union_rule_version.errors.full_messages }, status: :unprocessable_content
    end
  end

  def update
    authorize @union_rule_version

    if @union_rule_version.update(union_rule_version_params)
      render json: @union_rule_version
    else
      render json: { errors: @union_rule_version.errors.full_messages }, status: :unprocessable_content
    end
  end

  def destroy
    authorize @union_rule_version
    @union_rule_version.destroy
    head :no_content
  end

  private

  def set_union_rule_version
    id = validate_and_convert_id(:id)
    return unless id

    @union_rule_version = UnionRuleVersion.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def union_rule_version_params
    params.expect(union_rule_version: %i[union_association_id access_role_id rule_type value unit effective_from
                                         effective_until active])
  end
end
