class RepresentativesController < ApplicationController
  include PercentageValidation
  include SecureParams

  before_action :set_payee_and_engagement
  before_action :set_representative, only: %i[show update destroy]

  def index
    @representatives = policy_scope(@engagement.representatives.kept,
                                    policy_scope_class: PayeePolicy::Scope).includes(payee: %i[payment_config
                                                                                               addresses])
  end

  def create
    authorize @payee, :create?
    return render_no_data_error if params[:representatives].blank?

    reps = normalize_representatives_params
    result = process_representatives(reps)

    if result[:success]
      return unless validate_and_handle_percentage_sum(@representatives)

      @payee.check_and_update_onboarded_status
      render :create_multiple, status: :created
    else
      render_creation_error(result[:errors])
    end
  end

  def update
    authorize @payee, :update?
    if @representative.update(representative_params)
      rep_params = params[:representative]
      payee = upsert_payee(@representative.email, rep_params[:company_name])
      @representative.update(payee: payee) if payee

      return unless validate_and_handle_percentage_sum

      @payee.check_and_update_onboarded_status
      render :update
    else
      render json: {
        status: 'error',
        message: 'Failed to update representative'
      }, status: :unprocessable_content
    end
  end

  def destroy
    authorize @payee, :update?
    @representative.discard
    render json: {
      status: 'success',
      message: 'Representative deleted successfully'
    }
  end

  private

  def normalize_representatives_params
    params[:representatives].is_a?(Array) ? params[:representatives] : [params[:representatives]]
  end

  def process_representatives(reps)
    @representatives = []
    errors = []

    reps.each do |rep|
      if rep[:email] == @payee.payable.profile.email
        errors << 'Agent/Manager email cannot be the same as the associated Payee email.'
        next
      end

      begin
        representative = create_or_update_representative(rep)
        update_payment_config(rep, representative.payee) if rep[:payment_config].present?

        if representative.save
          @representatives << representative
        else
          errors << "#{rep[:email]}: #{representative.errors.full_messages.join(', ')}"
        end
      rescue ArgumentError => e
        errors << "#{rep[:email]}: #{e.message}"
      end
    end

    { success: errors.empty?, errors: errors }
  end

  def create_or_update_representative(rep)
    payee = upsert_payee(rep[:email], rep[:company_name])
    representative = @engagement.representatives.discarded.find_by(email: rep[:email], payee: payee)

    if representative
      representative.undiscard
      representative.update(extract_representative_attributes(rep))
      representative
    else
      @engagement.representatives.build(
        extract_representative_attributes(rep).merge(email: rep[:email], payee: payee)
      )
    end
  end

  def extract_representative_attributes(rep)
    attributes = {
      representative_type: rep[:representative_type],
      fee_rehearsal_percentage: rep[:fee_rehearsal_percentage],
      fee_performance_percentage: rep[:fee_performance_percentage]
    }
    attributes[:authorized_to_act] = rep[:authorized_to_act] if rep.key?(:authorized_to_act)
    if rep.key?(:check_authorization_received)
      attributes[:check_authorization_received] =
        rep[:check_authorization_received]
    end
    attributes
  end

  def update_payment_config(rep, payee)
    payee&.payment_config&.update(rep[:payment_config].permit(
      :payment_method, :bank_name, :routing_number, :account_type,
      :bank_account_number, :account_holder_name
    ))
  end

  def render_no_data_error
    render json: {
      status: 'error',
      message: 'No representative data provided'
    }, status: :unprocessable_content
  end

  def render_creation_error(errors)
    render json: {
      status: 'error',
      message: 'Failed to create representatives',
      errors: errors
    }, status: :unprocessable_content
  end

  def set_payee_and_engagement
    payee_id = validate_and_convert_id(:payee_id)
    return unless payee_id

    # Scope payee to current company to prevent unauthorized access
    company_member_ids = CompanyMember.where(company_id: current_company.id).ids
    external_member_ids = ExternalCompanyMember.where(company_id: current_company.id).ids

    @payee = Payee.where(
      "(payable_type = 'CompanyMember' AND payable_id IN (?)) OR
       (payable_type = 'ExternalCompanyMember' AND payable_id IN (?))",
      company_member_ids,
      external_member_ids
    ).find(payee_id)

    authorize @payee, :show?

    @engagement = @payee.internal_payee_engagement
    unless @engagement
      render json: {
        status: 'error',
        message: 'Engagement not found for this payee'
      }, status: :not_found
      nil
    end
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def set_representative
    id = validate_and_convert_id(:id)
    return unless id

    @representative = @engagement.representatives.kept.includes(payee: %i[payment_config addresses]).find(id)
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Representative not found' }, status: :not_found
  end

  def representative_params
    params.expect(
      representative: %i[email
                         representative_type
                         authorized_to_act
                         check_authorization_received
                         fee_rehearsal_percentage
                         fee_performance_percentage]
    )
  end

  def validate_and_handle_percentage_sum(cleanup_records = nil)
    validation_error = validate_percentage_sum
    if validation_error
      cleanup_records&.each(&:destroy)
      render json: {
        status: 'error',
        message: validation_error
      }, status: :unprocessable_content
      return false
    end
    true
  end

  def upsert_payee(email, company_name)
    return nil if email.blank?

    sanitized_email = sanitize_for_log(email)
    business_profile = BusinessProfile.find_or_create_by(email: email)

    updates = {}
    updates[:company_name] = company_name if company_name.present?
    business_profile.update(updates) if updates.any?

    external_company_member = ExternalCompanyMember.find_or_create_by(
      business_profile: business_profile,
      company: current_company
    )

    payee = Payee.find_by(payable: external_company_member)
    raise ArgumentError, "Email already #{payee.payee_type} of the company" if payee && !payee.is_rep

    if payee.nil?
      payee = Payee.create!(
        payable: external_company_member,
        payee_type: 'vendor',
        is_rep: true,
        job_start_date: @payee.job_start_date,
        work_location_id: @payee.work_location_id
      )
    end
    payee
  rescue ArgumentError
    raise
  rescue StandardError => e
    Rails.logger.error "Failed to create payee for #{sanitized_email}: #{sanitize_for_log(e.message)}"
    nil
  end
end
