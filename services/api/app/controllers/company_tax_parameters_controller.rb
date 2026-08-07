class CompanyTaxParametersController < ApplicationController
  include StageManageable

  before_action :set_company
  before_action :set_company_tax_parameter, only: [:show]

  def index
    @company_tax_parameters = @company.company_tax_parameters
    render json: @company_tax_parameters
  end

  def show
    render json: @company_tax_parameter
  end

  def bulk_update
    authorize @company, :update?

    tax_params = params[:tax_parameters] || []
    updated_count = 0

    # Sync with CheckHQ
    check_hq_service = CheckHqCompanyService.new
    result = check_hq_service.update_company_tax_params(@company.ext_api_id, tax_params)

    unless result[:success]
      return render json: { error: 'Failed to sync with CheckHQ', details: result[:details] }, status: :unprocessable_content
    end

    tax_params.each do |param|
      tax_parameter = @company.company_tax_parameters.find_by(ext_api_id: param[:id])
      next unless tax_parameter

      tax_param_data = {
        value: param[:applied_for] ? nil : param[:value],
        applied_for: param[:applied_for] || false
      }

      tax_parameter.update!(
        tax_param_value: tax_param_data.to_json
      )
      updated_count += 1
    end

    # Check if all tax parameters are filled
    all_filled = @company.company_tax_parameters.all? do |tax_param|
      next false if tax_param.tax_param_value.blank?

      parsed_value = begin
        JSON.parse(tax_param.tax_param_value)
      rescue StandardError
        {}
      end
      parsed_value.present? && parsed_value != {}
    end

    if all_filled
      mark_stage_status(@company, 'tax_parameters', 'complete')
    else
      mark_stage_status(@company, 'tax_parameters', 'partially_complete')
    end

    render json: { message: "#{updated_count} tax parameters updated" }
  end

  private

  def set_company
    @company = Company.find(params[:company_id])
  end

  def set_company_tax_parameter
    @company_tax_parameter = @company.company_tax_parameters.find(params[:id])
  end
end
