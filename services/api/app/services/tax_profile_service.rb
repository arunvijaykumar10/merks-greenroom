class TaxProfileService
  def initialize(payee)
    @payee = payee
  end

  def create_tax_profiles
    Rails.logger.info "Tax profile creation - Payee type: #{@payee.payee_type}, Ext API ID: #{@payee.ext_api_id}"
    return unless %w[employee contractor vendor loanout].include?(@payee.payee_type) && @payee.ext_api_id.present?

    form_service = CheckHqFormService.new

    if @payee.payee_type == 'employee'
      Rails.logger.info "Getting employee forms for: #{@payee.ext_api_id}"
      employee_forms = form_service.get_employee_forms(@payee.ext_api_id)
      Rails.logger.info "Employee forms response: #{employee_forms.inspect}"
    else
      Rails.logger.info "Getting contractor forms for: #{@payee.ext_api_id}"
      employee_forms = form_service.get_contractor_forms(@payee.ext_api_id)
      Rails.logger.info "Contractor forms response: #{employee_forms.inspect}"
    end
    existing_tax_profiles = @payee.tax_profiles.where(active: true)
    existing_form_ids = existing_tax_profiles.pluck(:ext_api_id)
    current_form_ids = employee_forms['results']&.map { |form_result| form_result['form']['id'] } || []
    # Reactivate existing inactive forms or create new ones
    new_form_ids = current_form_ids - existing_form_ids
    @payee.tax_profiles.where(ext_api_id: new_form_ids, active: false).update_all(active: true)

    truly_new_form_ids = new_form_ids - @payee.tax_profiles.where(ext_api_id: new_form_ids).pluck(:ext_api_id)

    employee_forms['results']&.each do |form_result|
      form = form_result['form']
      next unless truly_new_form_ids.include?(form['id'])

      form_details = if @payee.payee_type == 'employee'
                       form_service.get_form_details(@payee.ext_api_id, form['id'])
                     else
                       form_service.get_contractor_form_details(@payee.ext_api_id, form['id'])
                     end

      TaxProfile.create!(
        payee: @payee,
        jurisdiction: form['jurisdiction_name'] || form['description'],
        ext_api_id: form['id'],
        form_url: form['link'],
        form_parameters: form_details['parameters'] || [],
        form_data: {}
      )
    end

    # Deactivate removed forms
    removed_form_ids = existing_form_ids - current_form_ids
    existing_tax_profiles.where(ext_api_id: removed_form_ids).update_all(active: false)
  rescue StandardError => e
    Rails.logger.error "Tax profile creation failed for payee #{@payee.id}: #{e.message}"
    raise StandardError, e.message
  end
end
