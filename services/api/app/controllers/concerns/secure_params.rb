module SecureParams
  extend ActiveSupport::Concern
  include LogSanitization

  NUMERIC_ID_REGEX = /\A\d+\z/

  private

  def validate_numeric_id(param_name)
    id = params[param_name]
    return true if id.to_s.match?(NUMERIC_ID_REGEX)

    render json: {
      status: 'error',
      message: "Invalid #{param_name.to_s.humanize.downcase}"
    }, status: :bad_request
    false
  end

  def validate_and_convert_id(param_name)
    return nil unless params[param_name]
    return head :bad_request unless params[param_name].to_s.match?(NUMERIC_ID_REGEX)

    params[param_name].to_i
  end

  def resolve_access_role_id(access_role_param)
    return access_role_param if access_role_param.is_a?(Integer) || access_role_param.to_s.match?(NUMERIC_ID_REGEX)

    return nil unless access_role_param.is_a?(String) && access_role_param.match?(/[a-zA-Z]/)

    role = AccessRole.find_by(name: access_role_param, category: 'non-union')
    return role.id if role

    AccessRole.create!(name: access_role_param, category: 'non-union', role_type: 'employee').id
  end

  def find_company_scoped_payee(payee_id, company = current_company)
    Rails.logger.info "Finding payee #{sanitize_for_log(payee_id.to_s)} with Current.company: #{sanitize_for_log(Current.company&.id.to_s)}, current_company: #{sanitize_for_log(company&.id.to_s)}"

    if company.nil?
      Rails.logger.error 'No company context available for payee lookup'
      raise ActiveRecord::RecordNotFound, 'Payee not found'
    end

    # Check if payee exists at all
    payee_exists = Payee.exists?(payee_id)
    # amazonq-ignore-next-line CWE-117: payee_id sanitized with sanitize_for_log, payee_exists is boolean
    Rails.logger.info "Payee #{sanitize_for_log(payee_id.to_s)} exists in database: #{payee_exists}"

    if payee_exists
      payee = Payee.find(payee_id)
      Rails.logger.info "Payee #{sanitize_for_log(payee_id.to_s)} details: payable_type=#{sanitize_for_log(payee.payable_type.to_s)}, payable_id=#{sanitize_for_log(payee.payable_id.to_s)}"

      if payee.payable_type == 'CompanyMember'
        company_id = payee.payable&.company_id
        Rails.logger.info "CompanyMember company_id: #{sanitize_for_log(company_id.to_s)}, expected: #{sanitize_for_log(company.id.to_s)}"
      elsif payee.payable_type == 'ExternalCompanyMember'
        company_id = payee.payable&.company_id
        Rails.logger.info "ExternalCompanyMember company_id: #{sanitize_for_log(company_id.to_s)}, expected: #{sanitize_for_log(company.id.to_s)}"
      end
    end

    # Single query with joins instead of multiple queries
    result = Payee.joins(
      "LEFT JOIN company_members cm ON payees.payable_type = 'CompanyMember' AND payees.payable_id = cm.id
       LEFT JOIN external_company_members ecm ON payees.payable_type = 'ExternalCompanyMember' AND payees.payable_id = ecm.id"
    ).where('cm.company_id = ? OR ecm.company_id = ?', company.id, company.id)
                  .find_by(id: payee_id)

    if result.nil?
      Rails.logger.error "Payee #{sanitize_for_log(payee_id.to_s)} not found with company scoping for company #{sanitize_for_log(company.id.to_s)}"
      raise ActiveRecord::RecordNotFound, 'Payee not found'
    end

    result
  end
end
