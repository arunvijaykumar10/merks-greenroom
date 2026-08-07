class DocumentsController < ApplicationController
  include SecureParams

  before_action :authenticate_user
  before_action :set_documentable
  before_action :set_document, only: %i[show update destroy export_pdf export_csv]

  def index
    authorize_documentable_access(:show?)
    @documents = @documentable.documents.kept
    @documents = @documents.where(document_category: params[:category]) if params[:category].present?
    render :index
  end

  def show
    authorize_documentable_access(:show?)
    render json: @document.as_json.merge(
      file_url: @document.file.attached? ? rails_blob_url(@document.file) : nil,
      signed_id: @document.file.attached? ? @document.file.signed_id : nil
    )
  end

  def create
    authorize_documentable_access(:update?)

    created_documents = []
    errors = []

    params[:documents].each_with_index do |doc_params, index|
      existing_document = find_existing_document(doc_params)
      document = build_document(doc_params, existing_document)
      attach_file_to_new_document(document, doc_params[:file])

      if document.save
        existing_document&.discard
        created_documents << document
      else
        errors << { index: index, errors: document.errors.full_messages }
        break
      end
    end

    render_create_response(created_documents, errors)
  end

  def update
    authorize_documentable_access(:update?)

    if @document.update(document_update_params)
      attach_file_to_document if params[:file].present?
      update_documentable_status
      render_document_json(@document)
    else
      render_update_error
    end
  end

  def destroy
    authorize_documentable_access(:update?)
    update_documentable_status
    @document.discard
    head :no_content
  end

  def generate_report
    authorize_documentable_access(:show?)

    report_params = extract_report_params
    existing_report = find_existing_report(report_params)

    return render_existing_report(existing_report) if existing_report

    create_new_report(report_params)
  end

  def export_pdf
    authorize_documentable_access(:show?)

    return head :not_found unless @document.file.attached?

    base_name = if @document.document_type == 'generated_pdf' && @documentable.respond_to?(:generated_reports)
                  generated_report = @documentable.generated_reports.joins(:documents).find_by(documents: { id: @document.id })
                  generated_report&.report_name || "Report_#{@document.id}"
                elsif @document.file.attached? && @document.file.filename.present?
                  File.basename(@document.file.filename.to_s, '.*')
                elsif @document.title.present?
                  @document.title.parameterize
                else
                  "#{@document.document_type}_#{@document.id}"
                end

    filename = base_name.end_with?('.pdf') ? base_name : "#{base_name}.pdf"

    send_data @document.file.download,
              type: 'application/pdf',
              disposition: 'attachment',
              filename: filename
  rescue StandardError => e
    Rails.logger.error "PDF export failed: #{e.message}"
    render json: { status: 'error', message: 'PDF export failed' }, status: :internal_server_error
  end

  def export_csv
    authorize_documentable_access(:show?)

    return head :not_found unless @document.file.attached?
    return head :bad_request unless @document.document_type == 'generated_csv'

    base_name = if @documentable.respond_to?(:generated_reports)
                  generated_report = @documentable.generated_reports.joins(:documents).find_by(documents: { id: @document.id })
                  generated_report&.report_name || "Report_#{@document.id}"
                elsif @document.file.attached? && @document.file.filename.present?
                  File.basename(@document.file.filename.to_s, '.*')
                elsif @document.title.present?
                  @document.title.parameterize
                else
                  "#{@document.document_type}_#{@document.id}"
                end

    filename = base_name.end_with?('.csv') ? base_name : "#{base_name}.csv"

    send_data @document.file.download,
              type: 'text/csv',
              disposition: 'attachment',
              filename: filename
  rescue StandardError => e
    Rails.logger.error "CSV export failed: #{e.message}"
    render json: { status: 'error', message: 'CSV export failed' }, status: :internal_server_error
  end

  def report_history
    authorize_documentable_access(:show?)

    if @documentable.respond_to?(:generated_reports)
      reports = @documentable.generated_reports.includes(:documents).order(created_at: :desc)

      render json: {
        reports: reports.map do |report|
          pdf_doc = report.documents.find_by(document_type: 'generated_pdf')
          csv_doc = report.documents.find_by(document_type: 'generated_csv')

          {
            id: report.code,
            report_name: report.report_name,
            start_date: report.start_date,
            end_date: report.end_date,
            created_at: report.created_at,
            status: report.status,
            pdf_document_id: pdf_doc&.id,
            csv_document_id: csv_doc&.id,
            pdf_file_url: pdf_doc&.file&.attached? ? rails_blob_url(pdf_doc.file) : nil,
            csv_file_url: csv_doc&.file&.attached? ? rails_blob_url(csv_doc.file) : nil
          }
        end
      }
    else
      render json: { reports: [] }
    end
  end

  private

  def set_documentable
    if params[:payroll_run_id]
      id = validate_and_convert_id(:payroll_run_id)
      return unless id

      @documentable = policy_scope(PayrollRun).find(id)
    elsif params[:payee_id]
      id = validate_and_convert_id(:payee_id)
      return unless id

      @documentable = find_authorized_payee(id)
    elsif params[:company_id]
      id = validate_and_convert_id(:company_id)
      return unless id

      @documentable = policy_scope(Company).find(id)
    else
      render json: { status: 'error', message: 'Invalid documentable context' }, status: :bad_request
      nil
    end
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Resource not found' }, status: :not_found
  end

  def set_document
    id = validate_and_convert_id(:id)
    return unless id

    @document = @documentable.documents.find(id)
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Document not found' }, status: :not_found
  end

  def authorize_documentable_access(action)
    case @documentable
    when Company
      authorize @documentable, action
    when Payee
      authorize @documentable, action
    when PayrollRun
      authorize @documentable, action
    else
      raise Pundit::NotAuthorizedError, "Unknown documentable type: #{@documentable.class}"
    end
  end

  def find_authorized_payee(payee_id)
    authorized_companies = policy_scope(Company).ids
    company_member_ids = policy_scope(CompanyMember).where(company_id: authorized_companies).ids
    external_member_ids = policy_scope(ExternalCompanyMember).where(company_id: authorized_companies).ids

    policy_scope(Payee).where(
      "(payable_type = 'CompanyMember' AND payable_id IN (?)) OR
       (payable_type = 'ExternalCompanyMember' AND payable_id IN (?))",
      company_member_ids,
      external_member_ids
    ).find(payee_id)
  end

  def document_update_params
    params.permit(:document_category, :document_type, :title, :signed_at)
  end

  # amazonq-ignore CWE-22: Uses Rails signed ID verification which prevents tampering and path injection
  def attach_file_to_document
    if params[:file].is_a?(String)
      # amazonq-ignore CWE-22: Validated via signed ID verification below
      signed_id = params[:file].to_s.strip
      return if signed_id.blank?

      blob = ActiveStorage::Blob.find_signed(signed_id)
      @document.file.attach(blob) if blob
    else
      # amazonq-ignore-next-line CWE-22: File upload object, not a path string
      @document.file.attach(params[:file])
    end
  end

  def generate_report_csv(report_type, start_date, end_date)
    case report_type
    when 'payroll-register'
      PayrollReportExportService.new(
        company: @documentable,
        report: build_temp_report(start_date, end_date)
      ).generate_csv
    when 'union-reports-register'
      generate_union_report_csv(start_date, end_date)
    when 'payee-pay-stubs'
      generate_payee_stubs_csv(start_date, end_date)
    when 'company-taxes'
      generate_company_taxes_csv(start_date, end_date)
    else
      generate_default_csv(report_type, start_date, end_date)
    end
  end

  def render_document_json(document)
    render json: document.as_json.merge(
      file_url: document.file.attached? ? rails_blob_url(document.file) : nil,
      signed_id: document.file.attached? ? document.file.signed_id : nil
    )
  end

  def render_update_error
    render json: {
      status: 'error',
      message: 'Failed to update document',
      errors: @document.errors.full_messages
    }, status: :unprocessable_content
  end

  def update_documentable_status
    case @documentable
    when Payee
      @documentable.check_and_update_onboarded_status
    when Company
      # Company status updates handled elsewhere
    when PayrollRun
      # PayrollRun status updates handled elsewhere
    else
      # No status update needed for other types
    end
  end

  def find_existing_document(doc_params)
    base_conditions = {
      document_category: doc_params[:document_category],
      document_type: doc_params[:document_type]
    }
    base_conditions[:title] = doc_params[:title] if doc_params[:document_type] == 'custom'

    @documentable.documents.where(base_conditions)
                 .where.not(
                   id: @documentable.documents.where(base_conditions)
                     .where.not(replaces_document_id: nil).select(:replaces_document_id)
                 ).order(:created_at).last
  end

  def build_document(doc_params, existing_document)
    @documentable.documents.new(
      document_category: doc_params[:document_category],
      document_type: doc_params[:document_type],
      title: doc_params[:title],
      signed_at: doc_params[:signed_at],
      uploaded_by: Current.user_profile,
      replaces_document_id: existing_document&.id
    )
  end

  # amazonq-ignore CWE-22: Uses Rails signed ID verification which prevents tampering and path injection
  def attach_file_to_new_document(document, file_param)
    return if file_param.blank?

    if file_param.is_a?(String)
      # amazonq-ignore CWE-22: Validated via signed ID verification below
      signed_id = file_param.to_s.strip
      return if signed_id.blank?

      blob = ActiveStorage::Blob.find_signed(signed_id)
      document.file.attach(blob) if blob
    else
      # amazonq-ignore CWE-22: File upload object, not a path string
      document.file.attach(file_param)
    end
  rescue ActiveSupport::MessageVerifier::InvalidSignature
    Rails.logger.error 'Invalid signed blob ID provided'
  end

  def render_create_response(created_documents, errors)
    if errors.empty?
      update_documentable_status
      render json: {
        status: 'success',
        documents: created_documents.map do |doc|
          doc.as_json.merge(
            file_url: doc.file.attached? ? rails_blob_url(doc.file) : nil,
            signed_id: doc.file.attached? ? doc.file.signed_id : nil
          )
        end
      }, status: :created
    else
      render json: {
        status: 'error',
        message: 'Failed to create documents',
        errors: errors
      }, status: :unprocessable_content
    end
  end

  def generate_report_pdf(report_type, start_date, end_date)
    return unless report_type == 'payroll-register'

    pdf_service = PayrollReportExportService.new(
      company: @documentable,
      report: build_temp_report(start_date, end_date)
    )
    pdf_service.generate_pdf.render
  end

  def build_temp_report(start_date, end_date)
    {
      start_date: start_date,
      end_date: end_date,
      report_id: SecureRandom.uuid
    }
  end

  def extract_report_params
    {
      report_type: params[:report_type] || 'document-report',
      start_date: params[:start_date] ? Date.parse(params[:start_date]) : 30.days.ago.to_date,
      end_date: params[:end_date] ? Date.parse(params[:end_date]) : Date.current,
      selected_period: params[:selected_period]
    }
  end

  def find_existing_report(report_params)
    return unless @documentable.respond_to?(:generated_reports)

    @documentable.generated_reports.find_by(
      report_type: report_params[:report_type],
      start_date: report_params[:start_date],
      end_date: report_params[:end_date],
      status: 'completed'
    )
  end

  def render_existing_report(existing_report)
    pdf_doc = existing_report.documents.find_by(document_type: 'generated_pdf')
    csv_doc = existing_report.documents.find_by(document_type: 'generated_csv')

    render json: {
      status: 'exists',
      message: 'Report already exists for this period',
      pdf_document: format_document_json(pdf_doc),
      csv_document: format_document_json(csv_doc),
      report_code: existing_report.code
    }
  end

  def create_new_report(report_params)
    report_name = generate_report_name(report_params[:selected_period])
    pdf_content = generate_report_pdf(report_params[:report_type], report_params[:start_date], report_params[:end_date])
    csv_content = generate_report_csv(report_params[:report_type], report_params[:start_date], report_params[:end_date])

    pdf_document = create_document_with_content(pdf_content, report_name, 'pdf', 'generated_pdf')
    csv_document = create_document_with_content(csv_content, report_name, 'csv', 'generated_csv')

    generated_report = create_generated_report_record(report_params, report_name)
    associate_documents_with_report(pdf_document, csv_document, generated_report)

    render_new_report_success(pdf_document, csv_document, generated_report)
  end

  def generate_report_name(selected_period)
    timestamp = Time.current.to_i
    "#{selected_period || 'Custom'} Report #{timestamp}"
  end

  def create_document_with_content(content, report_name, extension, document_type)
    document = @documentable.documents.new(
      document_category: 'report',
      document_type: document_type,
      uploaded_by: Current.user_profile
    )

    content_type = extension == 'pdf' ? 'application/pdf' : 'text/csv'
    document.file.attach(
      io: StringIO.new(content),
      filename: "#{report_name}.#{extension}",
      content_type: content_type
    )

    document.save!
    document
  end

  def create_generated_report_record(report_params, report_name)
    return unless @documentable.respond_to?(:generated_reports)

    @documentable.generated_reports.create!(
      report_type: report_params[:report_type],
      report_name: report_name,
      start_date: report_params[:start_date],
      end_date: report_params[:end_date],
      status: 'completed'
    )
  end

  def associate_documents_with_report(pdf_document, csv_document, generated_report)
    return unless generated_report

    pdf_document.update!(generated_report: generated_report)
    csv_document.update!(generated_report: generated_report)
  end

  def render_new_report_success(pdf_document, csv_document, generated_report)
    render json: {
      status: 'success',
      pdf_document: format_document_json(pdf_document),
      csv_document: format_document_json(csv_document),
      report_code: generated_report&.code
    }
  end

  def format_document_json(document)
    return unless document

    document.as_json.merge(
      file_url: document.file.attached? ? rails_blob_url(document.file) : nil,
      signed_id: document.file.attached? ? document.file.signed_id : nil
    )
  end

  def handle_report_generation_error(error)
    Rails.logger.error "Report generation failed: #{error.message}"
    render json: {
      status: 'error',
      message: "Report generation failed: #{error.message}"
    }, status: :internal_server_error
  end
end
