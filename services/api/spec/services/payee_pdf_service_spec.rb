require 'rails_helper'

RSpec.describe PayeePdfService, type: :service do
  let(:user_profile) { create(:user_profile, first_name: 'John', last_name: 'Doe', email: JOHN_USER) }
  let(:company_member) { create(:company_member, profile: user_profile) }
  let(:payee) { create(:payee, payable: company_member, payee_type: 'employee') }
  let(:service) { described_class.new([payee]) }
  let(:pdf) { Prawn::Document.new }

  before do
    allow(payee).to receive_message_chain(:documents, :payee_tax_forms, :kept).and_return([])
    allow(payee).to receive_messages(company_name: 'Test Company', full_name: 'John Doe', onboarded?: true)
  end

  describe '#generate_pdf' do
    it 'generates a Prawn::Document object' do
      pdf = service.generate_pdf
      expect(pdf).to be_a(Prawn::Document)
    end

    it 'calls add_company_header and add_payee_section' do
      expect(service).to receive(:add_company_header)
      expect(service).to receive(:add_payee_section).with(anything, payee)
      service.generate_pdf
    end
  end

  describe '#add_company_header' do
    context 'with company name' do
      it 'adds company name and address' do
        allow(service).to receive(:get_company_address).and_return(nil)
        expect(pdf).to receive(:text).with('Test Company', size: 20, style: :bold, align: :center)
        expect(pdf).to receive(:move_down).with(30)
        service.send(:add_company_header, pdf)
      end
    end

    context 'without company name' do
      before { allow(payee).to receive(:company_name).and_return(nil) }

      it 'only moves down' do
        expect(pdf).to receive(:move_down).with(30)
        service.send(:add_company_header, pdf)
      end
    end
  end

  describe '#add_header' do
    it 'adds payee name and location info' do
      allow(service).to receive(:get_payee_address).and_return(nil)
      allow(pdf).to receive(:cursor).and_return(700)

      expect(pdf).to receive(:text).with('John Doe', size: 18, style: :bold)
      expect(pdf).to receive(:text).with('Employee • N/A', size: 12, color: '666666')
      expect(pdf).to receive(:move_down).with(15)

      service.send(:add_header, pdf, payee)
    end
  end

  describe '#section_header' do
    it 'adds section header with proper formatting' do
      allow(pdf).to receive(:cursor).and_return(700)

      expect(pdf).to receive(:move_down).with(16)
      expect(pdf).to receive(:text).with('Test Section', size: 14, style: :bold)
      expect(pdf).to receive(:move_down).with(8)

      service.send(:section_header, pdf, 'Test Section')
    end
  end

  describe '#render_rows' do
    let(:rows) { { 'Label' => 'Value', 'Label2' => 'Value2' } }

    it 'renders rows with labels and values' do
      allow(pdf).to receive(:cursor).and_return(700)
      allow(pdf).to receive(:text_box)
      allow(pdf).to receive(:move_down)

      service.send(:render_rows, pdf, rows)

      expect(pdf).to have_received(:text_box).with('Label', size: 12, at: [0, 700])
      expect(pdf).to have_received(:text_box).with('Value', size: 12, at: [250, 700], width: 300)
      expect(pdf).to have_received(:text_box).with('Label2', size: 12, at: [0, 700])
      expect(pdf).to have_received(:text_box).with('Value2', size: 12, at: [250, 700], width: 300)
      expect(pdf).to have_received(:move_down).with(25).twice
    end
  end

  describe '#render_table_section' do
    let(:headers) { ['#', 'Name', 'Amount'] }
    let(:rows) { [['1', 'Test', '$100']] }

    it 'renders table with headers and rows' do
      allow(pdf).to receive(:cursor).and_return(700)
      allow(service).to receive(:section_header)
      allow(pdf).to receive(:text_box)
      allow(pdf).to receive(:move_down)

      service.send(:render_table_section, pdf, 'Test Table', headers, rows)

      expect(pdf).to have_received(:text_box).with('#', size: 12, style: :bold, at: [0, 700])
      expect(pdf).to have_received(:text_box).with('Name', size: 12, style: :bold, at: [80, 700])
      expect(pdf).to have_received(:text_box).with('Amount', size: 12, style: :bold, at: [160, 700])
      expect(pdf).to have_received(:text_box).with('1', size: 12, at: [0, 700])
      expect(pdf).to have_received(:text_box).with('Test', size: 12, at: [80, 700])
      expect(pdf).to have_received(:text_box).with('$100', size: 12, at: [160, 700])
      expect(pdf).to have_received(:move_down).with(18).twice
    end
  end

  describe '#add_worker_email_section' do
    it 'adds worker email section' do
      allow(service).to receive(:get_payee_email).and_return(JOHN_USER)
      allow(service).to receive(:section_header)
      allow(service).to receive(:render_rows)

      service.send(:add_worker_email_section, pdf, payee)

      expect(service).to have_received(:section_header).with(pdf, 'Worker Email')
      expect(service).to have_received(:render_rows).with(pdf, {
                                                            'Worker invited email' => JOHN_USER,
                                                            'Worker account created' => 'Worker has created an account.'
                                                          })
    end
  end

  describe '#add_job_pay_section' do
    it 'adds job and pay information' do
      allow(service).to receive(:section_header)
      allow(service).to receive(:render_rows)
      allow(payee).to receive_message_chain(:internal_payee_engagement, :payee_union_config, :job_title,
                                            :name).and_return('Actor')
      allow(payee).to receive_messages(job_start_date: Date.parse(TEST_DATE), job_end_date: Date.parse('2025-12-31'),
                                       vendor?: false)
      allow(payee).to receive_message_chain(:internal_payee_engagement, :payee_union_config,
                                            :is_union_member).and_return(true)

      service.send(:add_job_pay_section, pdf, payee)

      expect(service).to have_received(:render_rows).with(pdf, {
                                                            'Job Title' => 'Actor',
                                                            'Union Status' => 'Union',
                                                            'Start/End Date' => '01/01/2025 - 12/31/2025'
                                                          })
    end
  end

  describe '#add_work_locations_section' do
    it 'adds work location information' do
      allow(service).to receive(:section_header)
      allow(service).to receive(:render_rows)
      allow(payee).to receive_message_chain(:work_location, :full_address).and_return('123 Main St, City, ST')

      service.send(:add_work_locations_section, pdf, payee)

      expect(service).to have_received(:render_rows).with(pdf, { 'Address' => '123 Main St, City, ST' })
    end
  end

  describe '#add_personal_info_section' do
    let(:profile) do
      double('Profile', email: JOHN_USER, phone_no: '555-1234', ssn: '123-45-6789', dob: Date.parse('1990-01-01'))
    end
    let(:address) do
      double('Address', address_line_1: '123 Test St', address_line_2: nil, city: 'Test City', state: 'TS',
                        zip_code: '12345')
    end

    context 'for company member' do
      it 'adds personal info for individual' do
        allow(service).to receive_messages(get_payee_profile: profile, get_payee_address: address,
                                           company_member?: true)
        allow(service).to receive(:section_header)
        allow(service).to receive(:render_rows)

        service.send(:add_personal_info_section, pdf, payee)

        expect(service).to have_received(:render_rows).with(pdf, {
                                                              'Email' => JOHN_USER,
                                                              'Phone' => '555-1234',
                                                              'Address' => EXPECTED_ADDRESS,
                                                              'SSN' => '123-45-6789',
                                                              'DOB' => '01/01/1990'
                                                            })
      end
    end

    context 'without profile' do
      it 'returns early' do
        allow(service).to receive(:get_payee_profile).and_return(nil)
        allow(service).to receive(:section_header)

        service.send(:add_personal_info_section, pdf, payee)

        expect(service).not_to have_received(:section_header)
      end
    end
  end

  describe '#add_adjustments_section' do
    context 'with adjustments' do
      let(:adjustment) do
        double('Adjustment', category: 'overtime', amount: 50, frequency: 'weekly', cost_code: 'OT001')
      end

      it 'renders adjustments table' do
        allow(payee).to receive_message_chain(:internal_payee_engagement, :payee_adjustments,
                                              :kept).and_return([adjustment])
        allow(service).to receive(:render_table_section)

        service.send(:add_adjustments_section, pdf, payee)

        expect(service).to have_received(:render_table_section).with(
          pdf, 'Adjustments', ['#', 'Category', 'Amount', 'Frequency', 'Cost Code'],
          [['1', 'Overtime', '$50', 'Weekly', 'OT001']], col_x: [0, 50, 150, 250, 350]
        )
      end
    end

    context 'without adjustments' do
      it 'shows no adjustments message' do
        allow(payee).to receive_message_chain(:internal_payee_engagement, :payee_adjustments, :kept).and_return([])
        allow(service).to receive(:section_header)

        expect(pdf).to receive(:text).with('No adjustments configured', size: 12)

        service.send(:add_adjustments_section, pdf, payee)
      end
    end
  end

  describe '#add_payment_rates_section' do
    context 'with payment rates' do
      let(:rate) { double('Rate', amount: 100, period: 'daily', cost_code: 'REG', earning_code: 'regular') }

      it 'renders payment rates table' do
        allow(payee).to receive_message_chain(:internal_payee_engagement, :payee_pay_rates, :kept).and_return([rate])
        allow(service).to receive(:render_table_section)

        service.send(:add_payment_rates_section, pdf, payee)

        expect(service).to have_received(:render_table_section).with(
          pdf, 'Payment Rates', ['#', 'Amount', 'Per Period', 'Cost Code', 'Earning Code'],
          [['1', '$100', 'daily', 'REG', 'Regular']], col_x: [0, 50, 150, 250, 350]
        )
      end
    end

    context 'without payment rates' do
      it 'shows no payment rates message' do
        allow(payee).to receive_message_chain(:internal_payee_engagement, :payee_pay_rates, :kept).and_return([])
        allow(service).to receive(:section_header)

        expect(pdf).to receive(:text).with('No payment rates configured', size: 12)

        service.send(:add_payment_rates_section, pdf, payee)
      end
    end
  end

  describe '#add_mandatory_forms_section' do
    context 'for employee' do
      it 'includes W-4 and I-9 forms' do
        allow(service).to receive(:get_payee_documents).and_return([])
        allow(service).to receive(:render_document_section)

        service.send(:add_mandatory_forms_section, pdf, payee)

        expect(service).to have_received(:render_document_section).with(
          pdf, 'Mandatory Forms', %w[w4_form i9_form], []
        )
      end
    end

    context 'for non-employee' do
      before { allow(payee).to receive(:payee_type).and_return('contractor') }

      it 'includes W-9 form only' do
        allow(service).to receive(:get_payee_documents).and_return([])
        allow(service).to receive(:render_document_section)

        service.send(:add_mandatory_forms_section, pdf, payee)

        expect(service).to have_received(:render_document_section).with(
          pdf, 'Mandatory Forms', ['w9_form'], []
        )
      end
    end
  end

  describe '#add_payment_info_section' do
    it 'adds payment method and tax form info' do
      allow(payee).to receive_message_chain(:payment_config, :payment_method, :humanize).and_return('Direct Deposit')
      allow(service).to receive(:section_header)
      allow(pdf).to receive(:cursor).and_return(700)

      expect(pdf).to receive(:move_down).with(10)
      expect(pdf).to receive(:text_box).with('Payment Method', size: 12, at: [0, 700])
      expect(pdf).to receive(:text_box).with('Direct Deposit', size: 12, at: [250, 700])
      expect(pdf).to receive(:move_down).with(18)
      expect(pdf).to receive(:text_box).with('End of the year tax forms', size: 12, at: [0, 700])
      expect(pdf).to receive(:text_box).with('Digital delivery for Form W2 and 1099', size: 12, at: [250, 700])
      expect(pdf).to receive(:move_down).with(20)

      service.send(:add_payment_info_section, pdf, payee)
    end
  end

  describe 'helper methods' do
    describe '#company_member?' do
      it 'returns true for CompanyMember payable' do
        expect(service.send(:company_member?, payee)).to be true
      end
    end

    describe '#get_document_name' do
      it 'returns proper document names' do
        expect(service.send(:get_document_name, 'w4_form')).to eq("W-4 (Employee's Withholding Certificate)")
        expect(service.send(:get_document_name, 'i9_form')).to eq('I-9 (Employment Eligibility Verification)')
        expect(service.send(:get_document_name, 'unknown')).to eq('Unknown')
      end
    end

    describe '#get_payee_email' do
      it 'returns profile email for company member' do
        allow(service).to receive(:company_member?).and_return(true)
        expect(service.send(:get_payee_email, payee)).to eq(JOHN_USER)
      end
    end
  end
end
