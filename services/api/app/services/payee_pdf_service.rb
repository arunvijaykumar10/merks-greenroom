class PayeePdfService
  DATE_FORMAT = '%m/%d/%Y'.freeze
  MIN_MARGIN = 50

  def initialize(payees)
    @payees = payees
  end

  def generate_pdf
    Prawn::Document.new(page_size: 'A4', margin: 40) do |pdf|
      add_company_header(pdf)

      @payees.each_with_index do |payee, index|
        add_payee_section(pdf, payee)
        pdf.start_new_page unless index == @payees.size - 1
      end
    end
  end

  private

  # === COMPANY HEADER ===
  def add_company_header(pdf)
    payee = @payees.first
    return pdf.move_down 30 unless payee&.company_name

    pdf.text payee.company_name, size: 20, style: :bold, align: :center
    company_address = get_company_address(payee)
    if company_address
      address_parts = [
        company_address.address_line_1,
        company_address.city,
        company_address.state,
        company_address.zip_code
      ].compact
      pdf.text address_parts.join(', '), size: 12, align: :center, color: '666666'
    end
    pdf.move_down 30
  end

  # === PAYEE SECTION ===
  def add_payee_section(pdf, payee)
    add_header(pdf, payee)
    add_worker_email_section(pdf, payee)
    add_job_pay_section(pdf, payee)
    add_work_locations_section(pdf, payee)
    add_personal_info_section(pdf, payee)

    add_agent_details_section(pdf, payee) if payee.payee_type == 'employee'
    add_allowances_section(pdf, payee) unless %w[vendor contractor].include?(payee.payee_type)
    add_payment_rates_section(pdf, payee) unless %w[vendor contractor].include?(payee.payee_type)

    add_mandatory_forms_section(pdf, payee)
    add_required_startwork_section(pdf, payee) if payee.payee_type == 'employee'

    add_payment_info_section(pdf, payee)
    add_recent_payments_section(pdf, payee)
    add_recent_requests_section(pdf, payee)
  end

  # === HEADER ===
  def add_header(pdf, payee)
    name = payee.full_name || '—'
    location = get_payee_address(payee)
    location_text = location ? "#{location.city}, #{location.state}" : 'N/A'

    pdf.start_new_page if pdf.cursor < 60 + MIN_MARGIN
    pdf.text name, size: 18, style: :bold
    pdf.text "#{payee.payee_type&.humanize} • #{location_text}", size: 12, color: '666666'
    pdf.move_down 15
  end

  # === SECTION HEADER HELPER ===
  def section_header(pdf, title, spacing: 8, margin: 16, approx_height: 30)
    pdf.start_new_page if pdf.cursor < approx_height + MIN_MARGIN
    pdf.move_down margin
    pdf.text title, size: 14, style: :bold
    pdf.move_down spacing
  end

  # === RENDER ROWS HELPER ===
  def render_rows(pdf, rows, label_x: 0, value_x: 250, line_height: 25, value_width: 300)
    rows.each do |label, value|
      estimated_height = line_height + 10
      pdf.start_new_page if pdf.cursor < estimated_height + MIN_MARGIN

      pdf.text_box label.to_s, size: 12, at: [label_x, pdf.cursor]
      pdf.text_box value.to_s, size: 12, at: [value_x, pdf.cursor], width: value_width
      pdf.move_down line_height
    end
  end

  # === TABLE RENDERING HELPER ===
  def render_table_section(pdf, title, headers, rows, col_x: nil, line_height: 18, approx_header_height: 25)
    total_table_height = approx_header_height + (rows.size * line_height)
    pdf.start_new_page if pdf.cursor < total_table_height + MIN_MARGIN

    section_header(pdf, title, spacing: 5)

    col_x ||= (0...headers.size).map { |i| i * 80 }

    headers.each_with_index { |h, i| pdf.text_box h.to_s, size: 12, style: :bold, at: [col_x[i], pdf.cursor] }
    pdf.move_down line_height

    rows.each do |row_data|
      row_height = line_height

      if headers[1] == 'Category' && row_data[1]
        category_height = pdf.height_of(row_data[1].to_s, size: 12, width: 90)
        row_height = [row_height, category_height + 4].max
      end

      pdf.start_new_page if pdf.cursor < row_height + MIN_MARGIN
      current_cursor = pdf.cursor

      row_data.each_with_index do |v, i|
        if i == 1 && headers[1] == 'Category'
          pdf.text_box v.to_s, size: 12, at: [col_x[i], current_cursor], width: 90
        else
          pdf.text_box v.to_s, size: 12, at: [col_x[i], current_cursor]
        end
      end
      pdf.move_down row_height
    end
  end

  # === DOCUMENT SECTIONS HELPER ===
  def render_document_section(pdf, title, doc_types, signed_documents)
    section_header(pdf, title)

    label_x = 0
    status_x = 250
    line_height = 18
    pdf.text_box 'Document', size: 12, style: :bold, at: [label_x, pdf.cursor]
    pdf.text_box 'Status', size: 12, style: :bold, at: [status_x, pdf.cursor]
    pdf.move_down line_height

    doc_types.each do |doc_type|
      pdf.start_new_page if pdf.cursor < line_height + MIN_MARGIN

      pdf.text_box get_document_name(doc_type), size: 12, at: [label_x, pdf.cursor], width: 220

      signed_doc = signed_documents.find { |d| d.document_type == doc_type }
      if signed_doc
        pdf.text_box 'Signed', size: 12, at: [status_x, pdf.cursor]
        pdf.move_down line_height
        pdf.text_box signed_doc.created_at.strftime('%m-%d-%Y %I:%M %p'), size: 11, at: [status_x, pdf.cursor]
      else
        pdf.text_box 'Not Signed', size: 12, at: [status_x, pdf.cursor]
      end
      pdf.move_down line_height
    end
  end

  # === WORKER EMAIL ===
  def add_worker_email_section(pdf, payee)
    section_header(pdf, 'Worker Email')
    email = get_payee_email(payee) || '—'
    account_status = payee.onboarded? ? 'Worker has created an account.' : 'Account not created yet.'

    render_rows(pdf, { 'Worker invited email' => email, 'Worker account created' => account_status })
  end

  # === JOB AND PAY ===
  def add_job_pay_section(pdf, payee)
    section_header(pdf, 'Job and Pay')
    job_title = payee.internal_payee_engagement&.payee_union_config&.job_title&.name || 'TBD'
    start_date = payee.job_start_date&.strftime(DATE_FORMAT) || 'N/A'
    end_date = payee.job_end_date&.strftime(DATE_FORMAT) || 'N/A'

    rows = { 'Job Title' => job_title }
    unless payee.vendor?
      union_status = payee.internal_payee_engagement&.payee_union_config&.is_union_member ? 'Union' : 'Non Union'
      rows['Union Status'] = union_status
    end
    rows['Start/End Date'] = "#{start_date} - #{end_date}"

    render_rows(pdf, rows)
  end

  # === WORK LOCATIONS ===
  def add_work_locations_section(pdf, payee)
    section_header(pdf, 'Work Locations')
    address = payee.work_location&.full_address || 'N/A'
    render_rows(pdf, { 'Address' => address })
  end

  # === PERSONAL INFO ===
  def add_personal_info_section(pdf, payee)
    profile = get_payee_profile(payee)
    return unless profile

    section_header(pdf, 'Personal Info')

    address = get_payee_address(payee)
    full_address = if address
                     [
                       address.address_line_1,
                       address.address_line_2,
                       address.city,
                       address.state,
                       address.zip_code
                     ].compact_blank.join(', ')
                   else
                     'N/A'
                   end

    rows = if company_member?(payee)
             {
               'Email' => profile.email || 'N/A',
               'Phone' => profile.phone_no || 'N/A',
               'Address' => full_address,
               'SSN' => profile.ssn || 'N/A',
               'DOB' => profile.dob ? profile.dob.strftime(DATE_FORMAT) : 'N/A'
             }
           else
             {
               'Company Name' => profile.company_name || 'N/A',
               'Email' => profile.email || 'N/A',
               'FEIN' => profile.fein || 'N/A',
               'Address' => full_address
             }
           end

    render_rows(pdf, rows)
    add_primary_contact_section(pdf, payee) unless company_member?(payee)
  end

  def add_primary_contact_section(pdf, payee)
    profile = get_payee_profile(payee)
    return if profile&.primary_contact.blank?

    contact = profile.primary_contact
    return unless contact.first_name.present? || contact.last_name.present? || contact.email.present?

    section_header(pdf, 'Primary Contact')
    rows = {
      'First Name' => contact.first_name || 'N/A',
      'Last Name' => contact.last_name || 'N/A',
      'Email' => contact.email || 'N/A'
    }
    render_rows(pdf, rows)
  end

  # === AGENT DETAILS ===
  def add_agent_details_section(pdf, payee)
    agents = payee.internal_payee_engagement&.representatives&.kept&.select { |r| r.representative_type == 'agent' }
    return if agents.blank?

    section_header(pdf, 'Agent Details')

    agents.each_with_index do |agent, idx|
      rows = {
        'Name' => agent.representative_type&.humanize || 'N/A',
        'Email' => agent.email || 'N/A',
        'Rehearsal Fee' => "#{agent.fee_rehearsal_percentage || 0}%",
        'Performance Fee' => "#{agent.fee_performance_percentage || 0}%",
        'Address' => 'N/A'
      }
      render_rows(pdf, rows)
      pdf.move_down 10 unless idx == agents.size - 1
    end
  end

  # === ADJUSTMENTS ===
  def add_allowances_section(pdf, payee)
    adjustments = payee.internal_payee_engagement&.payee_adjustments&.kept
    if adjustments&.any?
      headers = ['#', 'Category', 'Amount', 'Frequency', 'Cost Code']
      rows = adjustments.map.with_index do |adjustment, idx|
        [
          (idx + 1).to_s,
          adjustment.category&.humanize || 'N/A',
          "$#{adjustment.amount || '0'}",
          adjustment.frequency&.humanize || 'N/A',
          adjustment.cost_code || 'N/A'
        ]
      end
      render_table_section(pdf, 'Allowances', headers, rows, col_x: [0, 80, 180, 280, 380])
    else
      section_header(pdf, 'Allowances', spacing: 5)
      pdf.text 'No Allowances configured', size: 12
    end
  end

  # === PAYMENT RATES ===
  def add_payment_rates_section(pdf, payee)
    engagement = payee.internal_payee_engagement
    return unless engagement

    # Get pay rates based on company union transition status
    company = payee.payable.company
    rates = if company.union_transition_status == 'stable'
              engagement.payee_pay_rates.kept.active_records
            else
              engagement.payee_pay_rates.kept
            end

    headers = ['#', 'Amount', 'Per Period', 'Cost Code', 'Earning Code']
    if rates&.any?
      rows = rates.map.with_index do |rate, idx|
        [
          (idx + 1).to_s,
          "$#{rate.amount || '0'}",
          rate.period || 'N/A',
          rate.cost_code || 'N/A',
          rate.earning_code&.humanize || 'N/A'
        ]
      end
      render_table_section(pdf, 'Payment Rates', headers, rows, col_x: [0, 50, 150, 250, 350])
    else
      section_header(pdf, 'Payment Rates', spacing: 5)
      pdf.text 'No payment rates configured', size: 12
    end
  end

  # === MANDATORY FORMS ===
  def add_mandatory_forms_section(pdf, payee)
    types = payee.payee_type == 'employee' ? %w[i9_form] : ['w9_form']
    render_document_section(pdf, 'Mandatory Forms', types, get_payee_documents(payee))
  end

  # === REQUIRED STARTWORK ===
  def add_required_startwork_section(pdf, payee)
    types = %w[
      direct_deposit_authorization
      anti_harassment_policy
      confidentiality_agreement
      agent_manager_payment_authorization
      child_trust_payment_authorization
    ]
    render_document_section(pdf, 'Required Startwork', types, get_payee_documents(payee))
  end

  # === PAYMENT INFO ===
  def add_payment_info_section(pdf, payee)
    section_header(pdf, 'Payment Info')
    pdf.move_down 10
    label_x = 0
    value_x = 250
    line_height = 18
    method = payee.payment_config&.payment_method&.humanize || '—'

    pdf.text_box 'Payment Method', size: 12, at: [label_x, pdf.cursor]
    pdf.text_box method, size: 12, at: [value_x, pdf.cursor]
    pdf.move_down line_height

    pdf.text_box 'End of the year tax forms', size: 12, at: [label_x, pdf.cursor]
    pdf.text_box 'Digital delivery for Form W2 and 1099', size: 12, at: [value_x, pdf.cursor]
    pdf.move_down 20
  end

  # === RECENT PAYMENTS ===
  def add_recent_payments_section(pdf, payee)
    headers = ['Status', 'Issued', 'Payroll', 'Requests', 'Net Pay']
    row_data = [['Completed',
                 payee.job_start_date&.strftime('%d %b %Y') || 'N/A',
                 '—', '—', '—']]
    render_table_section(pdf, 'Recent Payments', headers, row_data)
  end

  # === RECENT REQUESTS ===
  def add_recent_requests_section(pdf, payee)
    headers = ['Status', 'Date', 'Item', 'Amount', 'Payment Status']
    row_data = [['Paid',
                 payee.job_start_date&.strftime('%d %b %Y') || 'N/A',
                 '—', '—', '—']]
    render_table_section(pdf, 'Recent Requests', headers, row_data)
  end

  # === HELPERS ===
  def get_payee_documents(payee)
    payee.documents.payee_tax_forms.kept
  end

  def get_payee_email(payee)
    company_member?(payee) ? payee.payable&.profile&.email : payee.payable&.business_profile&.email
  end

  def get_payee_profile(payee)
    company_member?(payee) ? payee.payable&.profile : payee.payable&.business_profile
  end

  def get_payee_address(payee)
    company_member?(payee) ? payee.payable&.profile&.addresses&.first : payee.payable&.business_profile&.addresses&.first
  end

  def company_member?(payee)
    payee.payable.is_a?(CompanyMember)
  end

  def get_company_address(payee)
    case payee.payable_type
    when 'CompanyMember', 'ExternalCompanyMember'
      payee.payable&.company&.primary_address
    else
      nil
    end
  end

  def get_all_doc_types
    {
      'i9_form' => 'I-9 (Employment Eligibility Verification)',
      'w9_form' => 'W-9 (Taxpayer Information Form)',
      'direct_deposit_authorization' => 'Direct deposit authorization',
      'anti_harassment_policy' => 'Anti harassment policy',
      'confidentiality_agreement' => 'Confidentiality agreement',
      'agent_manager_payment_authorization' => 'Agent manager payment authorization',
      'child_trust_payment_authorization' => 'Child trust payment authorization'
    }
  end

  def get_document_name(doc_type)
    get_all_doc_types[doc_type] || doc_type.humanize
  end
end
