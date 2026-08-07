class DocumentSettingsController < ApplicationController
  include SecureParams

  before_action :set_company
  before_action :set_document_setting, only: %i[show update destroy]

  def index
    authorize DocumentSetting
    policy_scope(@company.document_settings)
    @available_documents = @company.available_documents
  end

  def show
    authorize @document_setting
  end

  def create
    @document_setting = @company.document_settings.build(document_setting_params.merge(doc_type: 'custom'))
    authorize @document_setting

    if @document_setting.save
      render :show, status: :created
    else
      render json: { errors: @document_setting.errors }, status: :unprocessable_content
    end
  end

  def update
    authorize @document_setting
    if @document_setting.update(document_setting_params.merge(doc_type: 'custom'))
      render :show
    else
      render json: { errors: @document_setting.errors }, status: :unprocessable_content
    end
  end

  def destroy
    authorize @document_setting
    @document_setting.destroy
    head :no_content
  end

  private

  def set_company
    id = validate_and_convert_id(:company_id)
    return unless id

    @company = Company.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def set_document_setting
    id = validate_and_convert_id(:id)
    return unless id

    @document_setting = @company.document_settings.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def document_setting_params
    params.expect(document_setting: %i[name required])
  end
end
