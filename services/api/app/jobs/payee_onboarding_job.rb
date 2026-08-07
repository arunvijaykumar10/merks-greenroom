class PayeeOnboardingJob < ApplicationJob
  include LogSanitization

  queue_as :default
  
  # Prevent duplicate jobs for the same payee using Redis lock
  def self.perform_unique_later(payee_id)
    lock_key = "payee_onboarding_job:#{payee_id}"
    
    # Try to acquire lock for 5 minutes
    if Rails.cache.write(lock_key, true, expires_in: 5.minutes, unless_exist: true)
      Rails.logger.info "[PAYEE_ONBOARDING_DEBUG] Acquired lock for payee_id=#{payee_id}, enqueuing job"
      perform_later(payee_id)
    else
      Rails.logger.info "[PAYEE_ONBOARDING_DEBUG] Job already queued for payee_id=#{payee_id}, skipping"
    end
  end

  def perform(payee_id)
    payee = Payee.find(payee_id)

    unless payee.onboarding_complete?
      Rails.logger.info "PayeeOnboardingJob: Payee #{sanitize_for_log(payee_id)} onboarding incomplete. Skipping."
      payee.update!(onboarded: false)
      return
    end

    payee.update!(onboarded: true)

    payee.onboarding_stages.find_or_create_by(stage_key: 'payee_onboarding') do |stage|
      stage.status = 'completed'
      stage.completed_at = Time.current
      stage.updated_by = nil # No user context in background jobs
    end

    # this is not needed for mvp
    # create_cognito_user(payee) unless Rails.application.config.cognito.user_exists?(user_email(payee))
    update_company_status(payee)
    update_related_employees(payee) if payee.is_rep?
  rescue ActiveRecord::RecordNotFound
    Rails.logger.warn "PayeeOnboardingJob: Payee #{sanitize_for_log(payee_id)} not found. Skipping job."
  rescue StandardError => e
    Rails.logger.error "PayeeOnboardingJob failed for Payee #{sanitize_for_log(payee_id)}: #{e.class} - #{sanitize_for_log(e.message)}"
    Rails.logger.error e.backtrace.first(5).join("\n")
    raise e
  ensure
    Rails.cache.delete("payee_onboarding_job:#{payee_id}")
  end

  private

  def update_company_status(payee)
    company = payee.payable&.company
    return unless company

    company.onboarding_stages.find_or_create_by(
      stage_key: 'onboard_people',
      stageable: company
    ).update!(
      status: 'completed',
      completed_at: Time.current,
      updated_by: nil # No user context in background jobs
    )
    return unless company.approved? && company.timeline_onboarded? && !company.onboarded?

    company.update!(onboarded: true)
  end

  def create_cognito_user(payee)
    raise ArgumentError, "No email found for payee #{payee.id}" unless user_email(payee)

    Rails.application.config.cognito.invite_user(user_email(payee), user_attributes(payee))
  end

  def user_email(payee)
    if payee.payable.instance_of?(::CompanyMember)
      payee.payable.profile.email
    elsif payee.payable.instance_of?(::ExternalCompanyMember)
      payee.payable.business_profile&.email
    end
  end

  def user_attributes(payee)
    if payee.payable.instance_of?(::CompanyMember)
      {
        email: payee.payable.profile.email,
        given_name: payee.payable.profile.first_name,
        family_name: payee.payable.profile.last_name
      }
    elsif payee.payable.instance_of?(::ExternalCompanyMember)
      {
        email: payee.payable.business_profile&.email,
        given_name: payee.payable.business_profile&.company_name,
        family_name: payee.payable.business_profile&.company_name
      }
    end
  end

  def update_related_employees(representative_payee)
    Representative.kept.where(payee: representative_payee).includes(:internal_payee_engagement).find_each do |representative|
      employee_payee = representative.internal_payee_engagement&.payee
      employee_payee&.check_and_update_onboarded_status
    end
  end
end
