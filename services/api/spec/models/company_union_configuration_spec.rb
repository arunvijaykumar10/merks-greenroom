require 'rails_helper'

RSpec.describe CompanyUnionConfiguration, type: :model do
  let(:company) { create(:company) }
  let(:base_union_attrs) { { union_type: 'union', union_name: 'Test Union' } }
  let(:valid_configs) do
    {
      production: {
        musical_or_dramatic: 'musical',
        aea_employer_id: 'EMP123',
        aea_production_title: 'Test Production',
        aea_business_representative: 'John Doe'
      },
      development: {
        tier: 'tier1',
        aea_employer_id: 'EMP123',
        aea_production_title: 'Test Production',
        aea_business_representative: 'John Doe'
      }
    }
  end

  describe 'associations' do
    it { is_expected.to belong_to(:company) }
  end

  shared_examples 'validates field requirement' do |field|
    it 'is required when union_type is union' do
      config = build(:company_union_configuration, union_type: 'union', field => nil)
      config.valid?(:submit_for_review)
      expect(config.errors[field.to_sym]).to include("can't be blank")
    end

    it 'is not required when union_type is non-union' do
      config = build(:company_union_configuration, union_type: NON_UNION_TYPE, field => nil)
      expect(config).to be_valid
    end
  end

  describe 'validations' do
    describe 'union_type' do
      it 'validates presence and inclusion' do
        expect(build(:company_union_configuration, union_type: nil)).not_to be_valid
        expect(build(:company_union_configuration, union_type: 'invalid')).not_to be_valid
      end

      it 'accepts valid union types' do
        expect(build(:company_union_configuration,
                     base_union_attrs.merge(agreement_type: 'Broadway'))).to be_valid
        expect(build(:company_union_configuration, union_type: NON_UNION_TYPE)).to be_valid
      end
    end

    %w[union_name agreement_type].each do |field|
      describe field do
        it_behaves_like 'validates field requirement', field
      end
    end

    describe 'agreement_type' do
      it 'validates inclusion when union_type is union' do
        config = build(:company_union_configuration, union_type: 'union', agreement_type: 'invalid')
        config.valid?(:submit_for_review)
        expect(config.errors[:agreement_type]).to include('is not included in the list')
      end

      it 'accepts valid agreement types' do
        expect(build(:company_union_configuration,
                     base_union_attrs.merge(agreement_type: 'Broadway'))).to be_valid
        expect(build(:company_union_configuration,
                     base_union_attrs.merge(agreement_type: 'Production',
                                            agreement_type_configuration: valid_configs[:production]))).to be_valid
        expect(build(:company_union_configuration,
                     base_union_attrs.merge(agreement_type: 'Development',
                                            agreement_type_configuration: valid_configs[:development]))).to be_valid
      end
    end

    describe 'agreement_type_configuration' do
      %w[Production Development].each do |agreement_type|
        it "is required for #{agreement_type}" do
          config = build(:company_union_configuration,
                         base_union_attrs.merge(agreement_type: agreement_type, agreement_type_configuration: nil))
          config.valid?(:submit_for_review)
          expect(config.errors[:agreement_type_configuration]).to include("can't be blank")
        end
      end

      it 'is not required for Broadway' do
        expect(build(:company_union_configuration,
                     base_union_attrs.merge(agreement_type: 'Broadway',
                                            agreement_type_configuration: nil))).to be_valid
      end
    end
  end

  describe 'scopes' do
    let!(:configs) do
      {
        active: create(:company_union_configuration, union_type: NON_UNION_TYPE, active: true),
        inactive: create(:company_union_configuration, union_type: NON_UNION_TYPE, active: false),
        approved: create(:company_union_configuration, union_type: NON_UNION_TYPE, approved: true),
        pending: create(:company_union_configuration, union_type: NON_UNION_TYPE, approved: false),
        production: create(:company_union_configuration,
                           base_union_attrs.merge(agreement_type: 'Production',
                                                  agreement_type_configuration: valid_configs[:production]))
      }
    end

    it 'filters by status correctly' do
      expect(described_class.active).to include(configs[:active])
      expect(described_class.active).not_to include(configs[:inactive])
      expect(described_class.approved).to include(configs[:approved])
      expect(described_class.approved).not_to include(configs[:pending])
      expect(described_class.pending_approval).to include(configs[:pending])
      expect(described_class.by_agreement_type('Production')).to include(configs[:production])
    end
  end

  describe 'callbacks' do
    describe '#clear_union_fields_if_non_union' do
      it 'clears union fields when union_type is non-union' do
        config = build(:company_union_configuration,
                       base_union_attrs.merge(agreement_type: 'Production',
                                              agreement_type_configuration: { test: 'data' }))
        config.union_type = NON_UNION_TYPE
        config.union_name = nil
        config.agreement_type = nil
        config.agreement_type_configuration = nil
        config.save(validate: false)
        expect([config.union_name, config.agreement_type, config.agreement_type_configuration]).to all(be_nil)
      end

      it 'does not clear fields when union_type is union' do
        config = build(:company_union_configuration,
                       base_union_attrs.merge(agreement_type: 'Production'))
        config.valid?
        expect(config.union_name).to eq('Test Union')
        expect(config.agreement_type).to eq('Production')
      end
    end
  end

  describe 'validation methods' do
    describe '#validate_agreement_configuration' do
      %w[Production Development].each do |agreement_type|
        it "validates #{agreement_type} configuration" do
          config = build(:company_union_configuration,
                         base_union_attrs.merge(agreement_type: agreement_type,
                                                agreement_type_configuration: { invalid: 'config' }))
          config.valid?(:submit_for_review)
          expect(config.errors[:agreement_type_configuration]).to be_present
        end
      end

      it 'handles Dry::Types::ConstraintError' do
        config = build(:company_union_configuration,
                       base_union_attrs.merge(agreement_type: 'Production',
                                              agreement_type_configuration: { musical_or_dramatic: 'musical' }))
        allow(AgreementTypeConfiguration::ProductionConfig).to receive(:[]).and_raise(Dry::Types::ConstraintError.new(
                                                                                        'Invalid configuration', 'test'
                                                                                      ))
        config.valid?(:submit_for_review)
        expect(config.errors[:agreement_type_configuration]).to include('constraint violation: "test" violates constraints (Invalid configuration failed)')
      end
    end
  end

  describe 'instance methods' do
    describe '#update_filling_status' do
      let(:status_scenarios) do
        {
          partial_union_only: { union_type: 'union', union_name: nil, agreement_type: nil },
          complete_non_union: { union_type: NON_UNION_TYPE, company: create(:company) },
          complete_broadway: base_union_attrs.merge(agreement_type: 'Broadway'),
          partial_missing_config: base_union_attrs.merge(agreement_type: 'Production',
                                                         agreement_type_configuration: nil),
          partial_incomplete_config: base_union_attrs.merge(agreement_type: 'Production',
                                                            agreement_type_configuration: { musical_or_dramatic: 'musical' }),
          complete_production: base_union_attrs.merge(agreement_type: 'Production',
                                                      agreement_type_configuration: valid_configs[:production]),
          complete_development: base_union_attrs.merge(agreement_type: 'Development',
                                                       agreement_type_configuration: valid_configs[:development]),
          partial_missing_agreement: base_union_attrs.merge(agreement_type: nil)
        }
      end

      it 'sets correct filling status' do
        %i[partial_union_only partial_missing_config partial_incomplete_config
           partial_missing_agreement].each do |scenario|
          config = build(:company_union_configuration, status_scenarios[scenario])
          config.save(validate: false)
          expect(config.filling_status).to eq('partially_complete')
        end

        %i[complete_non_union complete_broadway complete_production complete_development].each do |scenario|
          config = if scenario == :complete_non_union
                     described_class.new(status_scenarios[scenario])
                   else
                     build(
                       :company_union_configuration, status_scenarios[scenario]
                     )
                   end
          config.save(validate: false)
          config.reload if scenario == :complete_non_union
          expect(config.filling_status).to eq('complete')
        end
      end
    end
  end
end
