class SalaryAdjustmentCategoriesController < ApplicationController
  include SecureParams

  before_action :set_company

  def index
    authorize @company
    @categories = SalaryAdjustmentCategory.active
    render json: {
      status: 'success',
      data: @categories.map do |category|
        {
          id: category.id,
          name: category.name,
          code: category.code,
          category_type: category.category_type
        }
      end
    }
  end

  private

  def set_company
    company_id = validate_and_convert_id(:company_id)
    return unless company_id

    @company = policy_scope(Company).find(company_id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end
end
