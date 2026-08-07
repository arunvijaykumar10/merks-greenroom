module PayeeFiltering
  extend ActiveSupport::Concern
  include LogSanitization

  PAYABLE_TYPE_CONDITION = "payees.payable_type = 'CompanyMember' AND payees.payable_id IN (?)".freeze

  private

  def build_base_payees
    policy_scope(
      Payee.includes(
        payable: %i[access_role profile business_profile user_profile]
      ).joins(
        "LEFT JOIN company_members cm ON payees.payable_type = 'CompanyMember' AND payees.payable_id = cm.id
         LEFT JOIN external_company_members ecm ON payees.payable_type = 'ExternalCompanyMember' AND payees.payable_id = ecm.id"
      ).where('cm.company_id = ? OR ecm.company_id = ?', @company.id, @company.id)
    )
  end

  def apply_search_filter(payees)
    return payees if params[:search].blank?

    sanitized_search = sanitize_search_term(params[:search])
    # amazonq-ignore-next-line CWE-79: search term sanitized with sanitize_sql_like and sanitize_for_log
    search_term = "%#{ActiveRecord::Base.sanitize_sql_like(sanitized_search)}%"

    # amazonq-ignore-next-line CWE-89: search term sanitized with sanitize_sql_like and used in parameterized queries
    matching_ids = Payee.joins(
      "LEFT JOIN company_members cm ON payees.payable_type = 'CompanyMember' AND payees.payable_id = cm.id
       LEFT JOIN external_company_members ecm ON payees.payable_type = 'ExternalCompanyMember' AND payees.payable_id = ecm.id
       LEFT JOIN user_profiles up ON cm.profile_id = up.id
       LEFT JOIN business_profiles bp ON ecm.business_profile_id = bp.id
       LEFT JOIN internal_payee_engagements ipe ON payees.id = ipe.payee_id
       LEFT JOIN payee_union_configs puc ON ipe.id = puc.internal_payee_engagement_id
       LEFT JOIN access_roles ar ON cm.access_role_id = ar.id"
    ).where('cm.company_id = ? OR ecm.company_id = ?', @company.id, @company.id)
                        .where(
                          "CONCAT(up.first_name, ' ', up.last_name) ILIKE ? OR bp.company_name ILIKE ? OR ar.name ILIKE ? OR puc.department ILIKE ? OR payees.payee_type ILIKE ? OR up.email ILIKE ? OR bp.email ILIKE ? OR CASE WHEN puc.is_union_member = true THEN 'union' WHEN puc.is_union_member = false OR puc.is_union_member IS NULL THEN 'non-union' END ILIKE ?",
                          search_term, search_term, search_term, search_term, search_term, search_term, search_term, search_term
                        ).ids

    payees.where(id: matching_ids)
  end

  def apply_custom_filters(payees)
    ransack_params = params[:q] || {}
    custom_filters = %i[job_title_category_eq job_title_name_eq name_eq email_eq
                        engagement_union_config_department_eq]

    custom_filters.each do |filter|
      next if ransack_params[filter].blank?

      payees = send("apply_#{filter}_filter", payees, ransack_params[filter])
    end

    @q = payees.ransack(ransack_params.except(*custom_filters))
    @q.result
  end

  def apply_standard_filters(payees)
    payees = payees.where(payee_type: params[:payee_type]) if params[:payee_type].present? && params[:payee_type] != 'all'
    payees = payees.where(onboarded: params[:onboarded] == 'true') if params[:onboarded].present? && params[:onboarded] != 'all'
    payees
  end

  def apply_job_title_category_eq_filter(payees, category)
    return filter_contractor_job_title(payees) if category.nil? || category == 'null'
    return filter_non_union_category(payees) if category == 'non-union'

    filter_specific_category(payees, category)
  end

  def apply_job_title_name_eq_filter(payees, name)
    return filter_payee_type_when_no_job_title(payees, name) if %w[vendor contractor employee
                                                                   loanout].include?(name.downcase)

    filter_specific_job_title(payees, name)
  end

  def apply_name_eq_filter(payees, name)
    return payees.none if name == 'N/A'

    filter_by_name(payees, name)
  end

  def apply_email_eq_filter(payees, email)
    return filter_null_emails(payees) if email == 'N/A'

    filter_specific_email(payees, email)
  end

  def apply_engagement_union_config_department_eq_filter(payees, department)
    return filter_null_departments(payees) if department == 'N/A'

    filter_specific_department(payees, department)
  end

  def filter_non_union_category(payees)
    non_union_ids = CompanyMember.joins(:access_role).where(access_roles: { category: 'non-union' }).ids
    external_ids = ExternalCompanyMember.where(company_id: @company.id).ids
    build_payee_conditions(payees, non_union_ids, external_ids)
  end

  def filter_specific_category(payees, category)
    company_member_ids = CompanyMember.joins(:access_role).where(access_roles: { category: category }).ids
    return payees.none unless company_member_ids.any?

    payees.where(PAYABLE_TYPE_CONDITION, company_member_ids)
  end

  def filter_contractor_job_title(payees)
    company_member_ids = CompanyMember.where.missing(:access_role).ids
    return payees.none unless company_member_ids.any?

    payees.where(PAYABLE_TYPE_CONDITION, company_member_ids)
  end

  def filter_payee_type_when_no_job_title(payees, payee_type)
    company_member_ids = CompanyMember.where.missing(:access_role).ids
    external_member_ids = ExternalCompanyMember.where(company_id: @company.id).ids

    conditions = []
    params_array = []

    if company_member_ids.any?
      conditions << "(payees.payable_type = 'CompanyMember' AND payees.payable_id IN (?))"
      params_array << company_member_ids
    end
    if external_member_ids.any?
      conditions << "(payees.payable_type = 'ExternalCompanyMember' AND payees.payable_id IN (?))"
      params_array << external_member_ids
    end
    return payees.none unless conditions.any?

    # amazonq-ignore-next-line CWE-89: conditions array contains only static SQL with placeholders, payee_type validated against whitelist
    payees.where("(#{conditions.join(' OR ')}) AND payees.payee_type = ?", *params_array, payee_type.downcase)
  end

  def filter_specific_job_title(payees, name)
    company_member_ids = CompanyMember.joins(:access_role).where(access_roles: { name: name }).ids
    external_member_ids = ExternalCompanyMember.joins(:access_role).where(access_roles: { name: name }).ids
    build_payee_conditions(payees, company_member_ids, external_member_ids)
  end

  def filter_by_name(payees, name)
    company_member_ids = CompanyMember.joins(:profile)
                                      .where("CONCAT(user_profiles.first_name, ' ', user_profiles.last_name) = ?", name).ids

    external_member_ids = ExternalCompanyMember.joins(:business_profile)
                                               .where(business_profiles: { company_name: name }).ids +
                          ExternalCompanyMember.joins(:user_profile)
                                               .where("CONCAT(user_profiles.first_name, ' ', user_profiles.last_name) = ?", name).ids

    build_payee_conditions(payees, company_member_ids, external_member_ids)
  end

  def filter_null_emails(payees)
    company_member_ids = CompanyMember.joins(:profile)
                                      .where("user_profiles.email IS NULL OR user_profiles.email = ''").ids
    external_member_ids = ExternalCompanyMember.joins(:business_profile)
                                               .where("business_profiles.email IS NULL OR business_profiles.email = ''").ids
    build_payee_conditions(payees, company_member_ids, external_member_ids)
  end

  def filter_specific_email(payees, email)
    company_member_ids = CompanyMember.joins(:profile).where(user_profiles: { email: email }).ids
    external_member_ids = ExternalCompanyMember.joins(:business_profile).where(business_profiles: { email: email }).ids
    build_payee_conditions(payees, company_member_ids, external_member_ids)
  end

  def filter_null_departments(payees)
    engagement_ids = InternalPayeeEngagement.left_joins(:payee_union_config)
                                            .where("payee_union_configs.id IS NULL OR payee_union_configs.department IS NULL OR payee_union_configs.department = ''").pluck(:payee_id)
    payee_ids_without_engagement = Payee.where.missing(:internal_payee_engagement)
                                        .ids
    all_na_ids = (engagement_ids + payee_ids_without_engagement).uniq
    return payees.none unless all_na_ids.any?

    payees.where(id: all_na_ids)
  end

  def filter_specific_department(payees, department)
    engagement_ids = InternalPayeeEngagement.joins(:payee_union_config)
                                            .where(payee_union_configs: { department: department }).pluck(:payee_id)
    return payees.none unless engagement_ids.any?

    payees.where(id: engagement_ids)
  end

  def build_payee_conditions(payees, company_member_ids, external_member_ids)
    conditions = []
    params_array = []

    if company_member_ids.any?
      conditions << PAYABLE_TYPE_CONDITION
      params_array << company_member_ids
    end

    if external_member_ids.any?
      conditions << "(payees.payable_type = 'ExternalCompanyMember' AND payees.payable_id IN (?))"
      params_array << external_member_ids
    end

    return payees.none unless conditions.any?

    payees.where(conditions.join(' OR '), *params_array)
  end

  def sanitize_search_term(term)
    return '' if term.blank?

    sanitize_for_log(term.to_s.strip.first(50))
  end
end
