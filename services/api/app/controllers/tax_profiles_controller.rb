class TaxProfilesController < ApplicationController
  before_action :set_tax_profile, only: [:update]

  def update
    authorize @tax_profile

    begin
      # Validate payee type
      valid_types = %w[employee loanout vendor contractor]
      unless valid_types.include?(@tax_profile.payee.payee_type)
        render json: {
          status: 'error',
          message: 'Invalid Payee Type'
        }, status: :unprocessable_content
        return
      end

      # Submit form to Check HQ first
      Rails.logger.info "Tax profile params: #{tax_profile_params.inspect}"
      form_service = CheckHqFormService.new
      if @tax_profile.payee.payee_type == 'employee'
        form_service.submit_form(
          @tax_profile.payee.ext_api_id,
          @tax_profile.ext_api_id,
          tax_profile_params[:form_data]
        )
      else
        form_service.submit_contractor_form(
          @tax_profile.payee.ext_api_id,
          @tax_profile.ext_api_id,
          tax_profile_params[:form_data]
        )
      end

      # Update local tax profile only if Check HQ submission succeeds
      if @tax_profile.update(tax_profile_params.merge(submitted: true))
        # Check if onboarding is complete
        @tax_profile.payee.check_and_update_onboarded_status

        render json: {
          status: 'success',
          message: 'Tax profile updated successfully',
          data: @tax_profile
        }
      end
    rescue StandardError => e
      render json: {
        status: 'error',
        message: "Failed to submit form to Check HQ: #{e.message}"
      }, status: :unprocessable_content
    end
  end

  private

  def set_tax_profile
    @tax_profile = TaxProfile.find(params[:id])
  rescue ActiveRecord::RecordNotFound
    render json: {
      status: 'error',
      message: 'Tax profile not found'
    }, status: :not_found
  end

  def tax_profile_params
    params.require(:tax_profile).permit(form_data: %i[name value])
  end
end
