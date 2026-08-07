require 'dry-types'

module AgreementTypeConfiguration
  module Types
    include Dry.Types()
  end

  # Common configuration attributes for AEA (Actors' Equity Association)
  AEACommonConfig = Types::Hash.schema(
    aea_employer_id: Types::String,
    aea_production_title: Types::String,
    aea_business_representative: Types::Coercible::String
  ).with_key_transform(&:to_sym)

  # A more general configuration that includes AEA details plus production type
  CommonProductionConfig = Types::Hash.schema(
    musical_or_dramatic: Types::String,
    aea_employer_id: Types::String,
    aea_production_title: Types::String,
    aea_business_representative: Types::Coercible::String
  ).with_key_transform(&:to_sym)

  # Specific agreement configurations
  ProductionConfig = CommonProductionConfig
  EquityOrLeagueProductionContractConfig = CommonProductionConfig
  OffBroadwayAgreementConfig = CommonProductionConfig

  DevelopmentConfig = Types::Hash.schema(
    tier: Types::String,
    aea_employer_id: Types::String,
    aea_production_title: Types::String,
    aea_business_representative: Types::Coercible::String
  ).with_key_transform(&:to_sym)
  DevelopmentAgreementConfig = DevelopmentConfig

  def self.required_fields_for(agreement_type, agreement_type_level: nil)
    case agreement_type
    when 'Production'
      fields = %i[employer_id production_title business_representative]
      fields << :agreement_type_level if agreement_type_level.present?
      fields
    when 'Development'
      fields = %i[employer_id production_title business_representative]
      fields << :agreement_type_level if agreement_type_level.present?
      fields
    else
      []
    end
  end
end
