require 'rails_helper'

RSpec.describe PayeeOnboarding do
  subject { described_class.new(form_data) }

  let(:form_data) do
    {
      'payee_type' => 'employee',
      'first_name' => 'John',
      'last_name' => 'Doe',
      'email' => 'john@example.com',
      'entity_name' => 'Test Entity',
      'entity_email' => 'entity@example.com',
      'gender' => 'Male',
      'ssn' => '123-45-6789',
      'has_agent' => true,
      'has_manager' => false,
      'agents' => [{ 'email' => 'agent@example.com' }],
      'payee_address' => {
        'address_1' => TEST_STREET_ADDRESS,
        'city' => TEST_CITY,
        'state' => 'TS',
        'zip_code' => '12345'
      },
      'union_config' => {
        'job_title' => { 'label' => 'Actor' },
        'union_status' => { 'label' => 'Union' }
      },
      'documents' => {
        'w4_form' => {
          'is_selects_doc_name' => true,
          'doc_title' => W4_FORM_TITLE
        }
      }
    }
  end

  describe '#initialize' do
    it 'populates attributes from form_data' do
      expect(subject.payee_type).to eq('employee')
      expect(subject.first_name).to eq('John')
      expect(subject.last_name).to eq('Doe')
    end
  end

  describe '#full_name' do
    context 'for individual payee' do
      it 'returns combined first and last name' do
        expect(subject.full_name).to eq('John Doe')
      end

      it "#{RETURNS_N_A} when names are blank" do
        subject.first_name = ''
        subject.last_name = ''
        expect(subject.full_name).to eq('N/A')
      end
    end

    context 'for entity payee' do
      before { allow(subject).to receive(:entity_payee?).and_return(true) }

      it 'returns entity name' do
        expect(subject.full_name).to eq('Test Entity')
      end
    end
  end

  describe '#primary_email' do
    it 'returns email when present' do
      expect(subject.primary_email).to eq('john@example.com')
    end

    it 'returns entity_email when email is blank' do
      subject.email = ''
      expect(subject.primary_email).to eq('entity@example.com')
    end

    it "#{RETURNS_N_A} when both emails are blank" do
      subject.email = ''
      subject.entity_email = ''
      expect(subject.primary_email).to eq('N/A')
    end
  end

  describe '#masked_ssn' do
    it 'returns SSN as-is' do
      expect(subject.masked_ssn).to eq('123-45-6789')
    end

    it "#{RETURNS_N_A} for blank SSN" do
      subject.ssn = ''
      expect(subject.masked_ssn).to eq('N/A')
    end
  end

  describe '#union_configuration' do
    it 'returns union config data' do
      config = subject.union_configuration
      expect(config['job_title']).to eq({ 'label' => 'Actor' })
      expect(config['union_status']).to eq({ 'label' => 'Union' })
    end

    it 'returns empty hash when no union config' do
      subject.instance_variable_set(:@union_config_data, nil)
      expect(subject.union_configuration).to eq({})
    end
  end

  describe '#selected_documents' do
    it 'returns documents with is_selects_doc_name true' do
      docs = subject.selected_documents
      expect(docs.length).to eq(1)
      expect(docs.first['doc_title']).to eq(W4_FORM_TITLE)
    end

    it 'returns empty array when no documents' do
      subject.documents = {}
      expect(subject.selected_documents).to eq([])
    end

    context 'with mixed document selection' do
      let(:form_data) do
        super().merge('documents' => {
                        'w4_form' => { 'is_selects_doc_name' => true, 'doc_title' => 'W-4 Form' },
                        'i9_form' => { 'is_selects_doc_name' => false, 'doc_title' => 'I-9 Form' },
                        'w9_form' => { 'is_selects_doc_name' => true, 'doc_title' => 'W-9 Form' }
                      })
      end

      it 'returns only selected documents' do
        docs = subject.selected_documents
        expect(docs.length).to eq(2)
        expect(docs.pluck('doc_title')).to contain_exactly('W-4 Form', 'W-9 Form')
      end
    end

    context 'with non-hash documents' do
      let(:form_data) { super().merge('documents' => 'not a hash') }

      it 'returns empty array' do
        expect(subject.selected_documents).to eq([])
      end
    end
  end

  describe '#has_representatives?' do
    it "#{RETURNS_TRUE} when has_agent is true" do
      expect(subject.has_representatives?).to be true
    end

    it "#{RETURNS_TRUE} when has_manager is true" do
      subject.has_agent = false
      subject.has_manager = true
      expect(subject.has_representatives?).to be true
    end

    it "#{RETURNS_FALSE} when both are false" do
      subject.has_agent = false
      subject.has_manager = false
      expect(subject.has_representatives?).to be false
    end
  end

  describe '#benefits' do
    context 'with hash benefits' do
      it 'returns benefits hash directly when set as hash' do
        allow(subject).to receive(:attributes).and_return({ 'benefits' => { 'opt_in_401k' => true } })
        expect(subject.benefits).to eq({ 'opt_in_401k' => true })
      end
    end

    context 'with JSON string benefits' do
      let(:form_data) { super().merge('benefits' => '{"opt_in_401k":true}') }

      it 'parses JSON string to hash' do
        expect(subject.benefits).to eq({ 'opt_in_401k' => true })
      end
    end

    context 'with invalid JSON' do
      let(:form_data) { super().merge('benefits' => 'invalid json') }

      it 'returns empty hash for invalid JSON' do
        expect(subject.benefits).to eq({})
      end
    end

    context 'without benefits' do
      let(:form_data) { super().merge('benefits' => nil) }

      it 'returns empty hash' do
        expect(subject.benefits).to eq({})
      end
    end
  end

  describe '#formatted_payee_type' do
    context 'without payee_subtype' do
      it 'returns payee_type only' do
        expect(subject.formatted_payee_type).to eq('employee')
      end
    end
  end

  describe '#individual_payee?' do
    context 'for employee type' do
      it RETURNS_TRUE do
        expect(subject.individual_payee?).to be true
      end
    end

    context 'for vendor_contractor with individual profile' do
      let(:form_data) do
        super().merge('payee_type' => 'vendor_contractor', 'profile_type' => { 'value' => 'individual' })
      end

      it RETURNS_TRUE do
        expect(subject.individual_payee?).to be true
      end
    end

    context 'for vendor_contractor with entity profile' do
      let(:form_data) { super().merge('payee_type' => 'vendor_contractor', 'profile_type' => { 'value' => 'entity' }) }

      it RETURNS_FALSE do
        expect(subject.individual_payee?).to be false
      end
    end
  end

  describe '#entity_payee?' do
    context 'for vendor_contractor with entity profile' do
      let(:form_data) { super().merge('payee_type' => 'vendor_contractor', 'profile_type' => { 'value' => 'entity' }) }

      it 'returns true' do
        expect(subject.entity_payee?).to be true
      end
    end

    context 'for employee' do
      it 'returns false' do
        expect(subject.entity_payee?).to be false
      end
    end

    context 'for vendor_contractor with individual profile' do
      let(:form_data) do
        super().merge('payee_type' => 'vendor_contractor', 'profile_type' => { 'value' => 'individual' })
      end

      it 'returns false' do
        expect(subject.entity_payee?).to be false
      end
    end
  end

  describe '#formatted_address' do
    context 'with complete address' do
      it 'formats all address parts' do
        expect(subject.formatted_address).to eq(EXPECTED_ADDRESS)
      end
    end

    context 'with partial address' do
      let(:form_data) { super().merge('payee_address' => { 'address_1' => TEST_STREET_ADDRESS, 'city' => TEST_CITY }) }

      it 'formats available parts only' do
        expect(subject.formatted_address).to eq('123 Test St, Test City')
      end
    end

    context 'with address_2' do
      let(:form_data) do
        super().merge('payee_address' => { 'address_1' => TEST_STREET_ADDRESS, 'address_2' => 'Apt 2',
                                           'city' => TEST_CITY })
      end

      it 'includes address_2 in formatting' do
        expect(subject.formatted_address).to eq('123 Test St, Apt 2, Test City')
      end
    end

    context 'with blank values' do
      let(:form_data) do
        super().merge('payee_address' => { 'address_1' => '123 Test St', 'address_2' => '', 'city' => 'Test City' })
      end

      it 'excludes blank values' do
        expect(subject.formatted_address).to eq('123 Test St, Test City')
      end
    end

    context 'with non-hash address' do
      let(:form_data) { super().merge('payee_address' => 'not a hash') }

      it RETURNS_N_A do
        expect(subject.formatted_address).to eq('N/A')
      end
    end

    context 'with nil address' do
      let(:form_data) { super().merge('payee_address' => nil) }

      it RETURNS_N_A do
        expect(subject.formatted_address).to eq('N/A')
      end
    end
  end

  describe 'private methods' do
    describe '#extract_label_from_field' do
      it 'extracts label from hash' do
        result = subject.send(:extract_label_from_field, { 'label' => 'Test Label' })
        expect(result).to eq('Test Label')
      end

      it 'extracts value from hash when no label' do
        result = subject.send(:extract_label_from_field, { 'value' => 'Test Value' })
        expect(result).to eq('Test Value')
      end

      it 'extracts symbol label from hash' do
        result = subject.send(:extract_label_from_field, { label: 'Symbol Label' })
        expect(result).to eq('Symbol Label')
      end

      it "#{RETURNS_N_A} for nil" do
        result = subject.send(:extract_label_from_field, nil)
        expect(result).to eq('N/A')
      end

      it "#{RETURNS_N_A} for empty string" do
        result = subject.send(:extract_label_from_field, '')
        expect(result).to eq('N/A')
      end
    end

    describe '#profile_type_value' do
      context 'with hash profile_type' do
        it 'extracts value from hash' do
          subject.profile_type = { 'value' => 'entity' }
          result = subject.send(:profile_type_value)
          expect(result).to eq('entity')
        end
      end

      context 'with symbol key hash' do
        it 'extracts value from symbol key' do
          subject.profile_type = { value: 'individual' }
          result = subject.send(:profile_type_value)
          expect(result).to eq('individual')
        end
      end

      context 'with nil profile_type' do
        it RETURNS_N_A do
          subject.profile_type = nil
          result = subject.send(:profile_type_value)
          expect(result).to eq('N/A')
        end
      end
    end

    describe '#populate_from_form_data' do
      it 'sets union_config_data instance variable' do
        union_data = { 'job_title' => { 'label' => 'Director' } }
        subject.send(:populate_from_form_data, { 'union_config' => union_data })
        expect(subject.instance_variable_get(:@union_config_data)).to eq(union_data)
      end

      it 'calls setter methods for each form data key' do
        expect(subject).to receive(:first_name=).with('Jane')
        expect(subject).to receive(:last_name=).with('Smith')
        subject.send(:populate_from_form_data, { 'first_name' => 'Jane', 'last_name' => 'Smith' })
      end

      it 'skips keys without setter methods' do
        expect { subject.send(:populate_from_form_data, { 'nonexistent_field' => 'value' }) }.not_to raise_error
      end
    end
  end
end
