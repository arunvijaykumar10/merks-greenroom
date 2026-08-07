require 'rails_helper'

RSpec.describe 'Filling Status Integration', type: :model do
  let(:company) { create(:company) }
  let(:valid_configs) do
    {
      production: { musical_or_dramatic: 'musical', aea_employer_id: 'EMP123', aea_production_title: 'Test Production',
                    aea_business_representative: 'John Doe' },
      development: { tier: 'tier1', aea_employer_id: 'EMP123', aea_production_title: 'Test Production',
                     aea_business_representative: 'John Doe' }
    }
  end

  shared_examples 'filling status behavior' do |factory_name, incomplete_attrs, complete_attrs, partial_attrs|
    it 'sets correct filling status' do
      incomplete_status = factory_name.in?(%i[company payroll_config]) ? 'incomplete' : 'partially_complete'
      expect(build(factory_name, incomplete_attrs).tap do |c|
        c.save(validate: false)
      end.filling_status).to eq(incomplete_status)
      expect(build(factory_name, complete_attrs).tap(&:save).filling_status).to eq('complete')
      expect(build(factory_name, partial_attrs).tap do |c|
        c.save(validate: false)
      end.filling_status).to eq('partially_complete')
    end
  end

  describe 'Standard model filling status' do
    model_configs = {
      company: {
        incomplete: { name: nil, code: nil, fein: nil, company_type: nil, phone: nil },
        complete: { name: 'Test', code: 'TEST-123', fein: '12-3456789', company_type: 'business', phone: '555-1234' },
        partial: { name: 'Test', code: nil, fein: nil, company_type: nil, phone: nil }
      },
      bank_config: {
        incomplete: { bank_name: nil, account_number: nil, routing_number_ach: nil, routing_number_wire: nil,
                      account_type: nil },
        complete: {},
        partial: { bank_name: 'Test Bank', account_number: nil, routing_number_ach: nil, routing_number_wire: nil,
                   account_type: nil }
      },
      payroll_config: {
        incomplete: { frequency: nil, period: nil, start_date: nil, check_start_number: nil },
        complete: {},
        partial: { frequency: 'monthly', period: nil, start_date: nil, check_start_number: nil }
      }
    }

    %i[company bank_config payroll_config].each do |model|
      describe "#{model.to_s.humanize} filling status" do
        it_behaves_like 'filling status behavior', model, model_configs[model][:incomplete],
                        model_configs[model][:complete], model_configs[model][:partial]
      end
    end
  end

  describe 'CompanyUnionConfiguration filling status' do
    let(:base_union_attrs) { { union_type: 'union', union_name: 'Test Union' } }
    let(:union_scenarios) do
      {
        non_union_complete: { union_type: 'non-union', company: create(:company) },
        union_partial_basic: { union_type: 'union', union_name: nil, agreement_type: nil },
        union_complete_broadway: base_union_attrs.merge(agreement_type: 'Broadway'),
        union_partial_no_config: base_union_attrs.merge(agreement_type: 'Production',
                                                        agreement_type_configuration: nil),
        union_partial_incomplete_config: base_union_attrs.merge(agreement_type: 'Production',
                                                                agreement_type_configuration: { musical_or_dramatic: 'musical' }),
        union_complete_production: base_union_attrs.merge(agreement_type: 'Production',
                                                          agreement_type_configuration: valid_configs[:production]),
        union_complete_development: base_union_attrs.merge(agreement_type: 'Development',
                                                           agreement_type_configuration: valid_configs[:development]),
        union_partial_no_agreement: base_union_attrs.merge(agreement_type: nil)
      }
    end

    it 'sets correct filling status for union configurations' do
      expect(CompanyUnionConfiguration.new(union_scenarios[:non_union_complete]).tap do |c|
        c.save(validate: false)
        c.reload
      end.filling_status).to eq('complete')

      %i[union_partial_basic union_partial_no_config union_partial_incomplete_config
         union_partial_no_agreement].each do |scenario|
        expect(build(:company_union_configuration, union_scenarios[scenario]).tap do |c|
          c.save(validate: false)
        end.filling_status).to eq('partially_complete')
      end

      %i[union_complete_broadway union_complete_production union_complete_development].each do |scenario|
        expect(build(:company_union_configuration, union_scenarios[scenario]).tap do |c|
          c.save(validate: false)
        end.filling_status).to eq('complete')
      end
    end
  end

  describe 'Company submit for review integration' do
    let(:company) do
      create(:company, name: 'Test', code: 'TEST-123', fein: '12-3456789', company_type: 'business', phone: '555-1234',
                       signature_type: 'single')
    end
    let!(:configs) do
      {
        primary_address: create(:address, addressable: company, address_type: 'primary'),
        bank_config: create(:bank_config, company: company),
        payroll_config: create(:payroll_config, company: company),
        union_config: CompanyUnionConfiguration.create!(company: company, union_type: 'non-union').tap(&:reload)
      }
    end

    before do
      # Create signature document
      create(:document,
             documentable: company,
             document_category: 'company_signature',
             document_type: 'primary_signature')
      company.reload
    end

    it 'validates submission requirements' do
      expect(company.all_tables_complete?).to be true
      expect(company.validate_for_review).to be true

      %w[bank_config payroll_config union_config].each do |config_name|
        configs[config_name.to_sym].update_column(:filling_status, 'incomplete')
        company.reload
        expect(company.all_tables_complete?).to be false
        configs[config_name.to_sym].update_column(:filling_status, 'complete')
        company.reload
      end

      company.update_column(:filling_status, 'incomplete')
      expect(company.all_tables_complete?).to be false
      company.update_column(:filling_status, 'complete')

      company.signature.purge
      expect(company.all_tables_complete?).to be false
    end
  end
end
