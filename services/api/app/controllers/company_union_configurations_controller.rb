class CompanyUnionConfigurationsController < ApplicationController
  include SecureParams
  include StageManageable

  before_action :set_company
  before_action :set_company_union_configuration, only: %i[update destroy show]

  def index
    @company_union_configurations = policy_scope(CompanyUnionConfiguration).where(company_id: @company.id, active: true)
    authorize @company_union_configurations if @company_union_configurations.any?
    @message = 'Company union configurations retrieved successfully'
    render :index
  end

  def upsert
    @company_union_configuration ||= @company.company_union_configuration.build
    authorize @company_union_configuration, policy_class: CompanyScopedPolicy

    params_hash = company_union_configuration_params

    # Only deactivate existing configs when switching between union types (union <-> non-union)
    if @company_union_configuration.new_record?
      existing_union_type = @company.company_union_configuration.where(active: true).first&.union_type
      union_type_switching = existing_union_type.present? &&
                             params_hash[:union_type].present? &&
                             existing_union_type != params_hash[:union_type]

      if union_type_switching
        @company.company_union_configuration.where(active: true).update_all(active: false)
      end
    end

    # Clear other fields when changing from union to non-union
    if @company_union_configuration.union_type == 'union' && params_hash[:union_type] == 'non-union'
      params_hash = params_hash.merge(union_name: nil, agreement_type: nil, agreement_type_configuration: {})
    end

    if @company_union_configuration.update(params_hash)
      # Start union transition and update effective dates when union changes
      # if params[:effective_date].present? && original_union_type != params_hash[:union_type]
      #   @company.start_union_transition!(params_hash[:union_type], params[:effective_date])
      # end

      # Mark stage based on completion status across all configs
      overall_status = @company.company_union_configuration.active.all? { |c| c.filling_status == 'complete' } ? 'complete' : 'partially_complete'
      mark_stage_status(@company, 'union_config', overall_status)
      @message = @company_union_configuration.persisted? ? 'Company union configuration saved successfully' : 'Created new company union configuration'
      render :show, status: :ok
    else
      render json: { status: 'error', message: @company_union_configuration.errors.full_messages },
             status: :unprocessable_content
    end
  end

  def show
    authorize @company_union_configuration, policy_class: CompanyScopedPolicy
    @message = 'Company union configuration retrieved successfully'
    render :show
  end

  def create
    upsert
  end

  def update
    upsert
  end

  def destroy
    authorize @company_union_configuration, policy_class: CompanyScopedPolicy
    @company_union_configuration.update(active: false)
    head :no_content
  end

  private

  def set_company
    id = validate_and_convert_id(:company_id)
    return unless id

    @company = Company.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def set_company_union_configuration
    id = validate_and_convert_id(:id)
    return unless id

    @company_union_configuration = @company.company_union_configuration.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def company_union_configuration_params
    params.expect(company_union_configuration: [:union_type, :union_name, :agreement_type, :agreement_type_level, :active,
                                                { agreement_type_configuration: {} }])
  end
end
