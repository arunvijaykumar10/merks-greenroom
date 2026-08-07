class Pdf::PdfController < ApplicationController
  include SecureParams

  DATE_FORMAT = '%m/%d/%Y'.freeze

  def export_payees
    authorize Current.company, :show?
    payee_ids = (params[:payee_ids] || []).select { |id| id.to_s.match?(/\A\d+\z/) }.map(&:to_i)
    @payees = Current.company.payees.includes(:payable, :tax_profiles, :payment_config, :work_location,
                                              :addresses).where(id: payee_ids)

    # amazonq-ignore-next-line CWE-915: passing ActiveRecord relation to PDF service for rendering, not mass assignment
    pdf_service = PayeePdfService.new(@payees)
    pdf_data = pdf_service.generate_pdf.render

    send_data pdf_data,
              type: 'application/pdf',
              disposition: 'attachment'
  rescue StandardError => e
    Rails.logger.error "PDF Export Error: #{sanitize_for_log(e.message)}"
    render json: { status: 'error', message: 'PDF generation failed' }, status: :internal_server_error
  end

  private

  def setup_payee_and_company
    payee_id = validate_and_convert_id(:payee_id)
    if payee_id
      @payee = Payee.find(payee_id)
      authorize @payee, :show?
      @company = @payee.payable&.company if @payee.payable.is_a?(CompanyMember)
    else
      @payee = nil
      @company = Current.company
      authorize @company, :show? if @company
    end
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end
end
