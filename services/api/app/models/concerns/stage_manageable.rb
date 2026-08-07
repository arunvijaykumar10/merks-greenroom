module StageManageable
  extend ActiveSupport::Concern

  def mark_stage_status(company, stage_key, filling_status)
    stage = company.onboarding_stages.find_or_initialize_by(stage_key: stage_key)

    filling_status = case stage_key
                     when 'company_details'
                       company.send(:update_filling_status)
                       payroll_status = company.payroll_config&.filling_status
                       company_status = company.filling_status

                       if company_status == payroll_status
                         filling_status
                       elsif company_status != payroll_status
                         'partially_complete'
                       else
                         'not_started'
                       end

                     when 'signature_setup'
                       signature_status(company)

                     else
                       filling_status
                     end

    case filling_status
    when 'partially_complete'
      stage.status       = 'partially_completed'
      stage.completed_at = nil
      stage.started_at   = Time.current
    when 'complete'
      stage.status       = 'completed'
      stage.completed_at = Time.current
    else
      stage.status       = 'not_started'
      stage.completed_at = nil
      stage.started_at   = nil
    end
    stage.updated_by = Current.user_profile
    stage.save!
    stage
  end

  private

  def signature_status(company)
    signature = signature_present?(company)
    check_number = check_number_present?(company)
    delivery_preference = delivery_preference_selected?(company)

    if signature && check_number && delivery_preference
      'complete'
    elsif signature || check_number || delivery_preference
      'partially_complete'
    else
      'incomplete'
    end
  end

  def signature_present?(company)
    company.signature.present? && company.signature.attached?
  end

  def check_number_present?(company)
    company.payroll_config&.check_start_number.present?
  end

  def delivery_preference_selected?(company)
    company.payroll_config&.check_delivery_preference.present?
  end
end
