require 'csv'
require 'rubyXL'

NOT_FOUND = 'No company cost codes found'.freeze

class CompanyCostCodeConfigsController < ApplicationController
  include SecureParams
  include StageManageable

  before_action :set_company, except: [:download_boilerplate]

  def index
    authorize @company
    skip_policy_scope
    @config = @company.company_cost_code_config
    if @config&.data
      render json: @config
    else
      render json: { error: NOT_FOUND }, status: :not_found
    end
  end

  def show
    authorize @company

    @config = @company.company_cost_code_config
    return render json: { error: NOT_FOUND }, status: :not_found unless @config&.data

    render json: @config
  end

  def create
    authorize @company

    return render json: { error: 'File is required' }, status: :bad_request if params[:file].blank?
    return render json: { error: 'Invalid file' }, status: :bad_request unless params[:file].respond_to?(:path)

    begin
      custom_codes = if csv_file?(params[:file])
                       parse_csv_file(params[:file])
                     else
                       # amazonq-ignore-next-line CWE-22: file validated with respond_to?(:path) before parsing
                       workbook = RubyXL::Parser.parse(params[:file])
                       CompanyCostCodeConfig.parse_workbook(workbook)
                     end

      merged_codes = CompanyCostCodeConfig.merge_with_boilerplate(custom_codes)
      config = @company.company_cost_code_config || @company.build_company_cost_code_config
      config.update!(code_type: 'custom', data: merged_codes)

      mark_stage_status(@company, 'cost_codes', 'complete')

      render json: config, status: :created
    rescue StandardError => e
      render json: { error: "Failed to update cost codes: #{e.message}" }, status: :unprocessable_content
    end
  end

  def set_boilerplate
    authorize :company_cost_code_config, :set_boilerplate?

    boilerplate = CompanyCostCodeConfig.boilerplate.first
    return render json: { error: 'Boilerplate not found' }, status: :not_found unless boilerplate

    config = @company.company_cost_code_config || @company.build_company_cost_code_config
    config.update!(code_type: 'boilerplate', data: boilerplate.data)

    if params[:status] == 'skipped'
      stage = @company.onboarding_stages.find_or_create_by(stage_key: 'cost_codes')
      stage.update!(status: 'skipped', skipped_at: Time.current, updated_by: current_user)

      render json: { message: 'Boilerplate applied & stage skipped' }
    else
      mark_stage_status(@company, 'cost_codes', 'complete')
      render json: config
    end
  rescue StandardError => e
    render json: { error: e.message }, status: :unprocessable_content
  end

  def download_boilerplate
    authorize :company_cost_code_config, :download_boilerplate?

    boilerplate = CompanyCostCodeConfig.boilerplate.first
    return render json: { error: 'Boilerplate not found' }, status: :not_found unless boilerplate&.data

    generate_csv_file(boilerplate.data, 'greemroom_cost_codes.csv')
  end

  def download_company
    authorize :company_cost_code_config, :download_company?

    config = @company.company_cost_code_config
    return render json: { error: NOT_FOUND }, status: :not_found unless config&.data

    generate_csv_file(config.data, "#{@company.name}_cost_codes.csv")
  end

  def update
    authorize @company

    if params[:status] == 'skipped'
      stage = @company.onboarding_stages.find_or_create_by(stage_key: 'cost_codes')
      stage.update!(status: 'skipped', skipped_at: Time.current, updated_by: current_user)
      render json: { message: 'Status updated successfully' }
    else
      render json: { error: 'Invalid update parameters' }, status: :unprocessable_content
    end
  rescue StandardError => e
    render json: { error: e.message }, status: :unprocessable_content
  end

  private

  def set_company
    id = validate_and_convert_id(:company_id)
    return unless id

    @company = Company.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def csv_file?(file)
    file.content_type == 'text/csv' || file.original_filename&.downcase&.end_with?('.csv')
  end

  def parse_csv_file(file)
    cost_codes = []
    code_numbers = Set.new

    CSV.foreach(file.path, headers: true, header_converters: :downcase) do |row|
      code_number = row['code number']&.strip
      code_class = row['code class']&.strip
      expense_name = row['expense name']&.strip
      expense_description = row['expense description']&.strip || ''

      next if code_number.blank? || code_class.blank? || expense_name.blank?

      raise ArgumentError, "Duplicate code number found: #{code_number}" if code_numbers.include?(code_number)

      code_numbers.add(code_number)

      cost_codes << {
        'id' => cost_codes.length + 1,
        'code_number' => code_number,
        'code_class' => code_class,
        'expense_name' => expense_name,
        'expense_description' => expense_description
      }
    end

    cost_codes
  end

  def generate_csv_file(data, filename)
    csv_string = CSV.generate do |csv|
      csv << ['Code Number', 'Code Class', 'Expense Name', 'Expense Description']
      data.each do |cost_code|
        csv << [cost_code['code_number'], cost_code['code_class'], cost_code['expense_name'],
                cost_code['expense_description']]
      end
    end

    send_data csv_string, filename: filename, type: 'text/csv'
  end
end
