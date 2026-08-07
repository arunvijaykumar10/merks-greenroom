class BankAuthorizationsController < ApplicationController
  include SecureParams

  before_action :set_company

  def create
    authorize @company

    owner = @company.owned_by
    signer_params = {
      signer_name: "#{owner.first_name} #{owner.last_name}",
      signer_title: 'Owner',
      email: owner.email
    }

    check_hq_service = CheckHqCompanyService.new
    result = check_hq_service.get_bank_authorization_url(@company.ext_api_id, signer_params)

    if result[:success]
      render json: {
        status: 'success',
        data: { url: result[:data]['url'] }
      }
    else
      render json: {
        status: 'error',
        message: result[:error]
      }, status: :unprocessable_content
    end
  end

  private

  def set_company
    id = validate_and_convert_id(:company_id)
    return unless id

    @company = policy_scope(Company).find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end
end
