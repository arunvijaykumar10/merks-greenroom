class AccessRolesController < ApplicationController
  include SecureParams
  include UnionRuleCalculator

  allow_unauthenticated_access only: %i[admin_roles employee_roles]
  skip_before_action :set_company_context, only: %i[admin_roles employee_roles]
  skip_after_action :verify_authorized, only: %i[admin_roles employee_roles]
  skip_after_action :verify_policy_scoped, only: %i[admin_roles employee_roles]

  def index
    @access_roles = policy_scope(AccessRole)
    render :index
  end

  def show
    id = validate_and_convert_id(:id)
    return unless id

    @access_role = AccessRole.find(id)
    authorize @access_role
    @union_rules = filter_union_rules_for_payee
    render :show
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def update
    id = validate_and_convert_id(:id)
    return unless id

    @access_role = AccessRole.find(id)
    authorize @access_role
    @union_rules = filter_union_rules_for_payee

    if params[:increment_rules]
      update_union_rule_amounts(@union_rules)
    end

    if params[:non_weekly_compensation_rules]
      update_non_weekly_compensation_rules(@union_rules)
    end

    @union_rules
    render :show
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def admin_roles
    @admin_roles = AccessRole.where(role_type: 'admin')
    render :admin_roles
  end

  def employee_roles
    if params[:company_union_config_id].present?
      company_union_config = CompanyUnionConfiguration.find_by(id: params[:company_union_config_id])
      if company_union_config
        union = Union.find_by(name: company_union_config.union_name)
        @union_roles = AccessRole.where(
          role_type: 'employee',
          category: 'union',
          union_association_id: union&.id,
          agreement_type: company_union_config.agreement_type
        )

        if company_union_config.agreement_type_level.present?
          @union_roles = @union_roles.joins(:union_rule_versions)
                                     .where(union_rule_versions: { level: company_union_config.agreement_type_level })
                                     .distinct
        end

        @company_union_config = company_union_config
      else
        @union_roles = AccessRole.where(role_type: 'employee', category: 'union')
      end
    else
      @union_roles = AccessRole.where(role_type: 'employee', category: 'union')
    end

    @non_union_roles = AccessRole.where(role_type: 'employee', category: 'non-union')
    @union_roles = filter_union_roles_by_dramatic_config(@union_roles)

    render :employee_roles
  end

  private

  def filter_union_rules_for_payee
    return [] unless @access_role.category == 'union'

    company = Current.company
    return [] unless company

    company_union_config = company.company_union_configuration&.find_by(id: params[:company_union_config_id])
    return [] unless company_union_config

    filtered_rules = @access_role.union_rule_versions.active.where(agreement_type: company_union_config.agreement_type)

    if company_union_config.agreement_type_level.present?
      filtered_rules = filtered_rules.where("level = ? OR level = '' OR level IS NULL", company_union_config.agreement_type_level)
    end

    filtered_rules
  end

  def access_role_params
    params.expect(access_role: %i[name category role_type])
  end
end
