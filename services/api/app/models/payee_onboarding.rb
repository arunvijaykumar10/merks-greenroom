# frozen_string_literal: true

class PayeeOnboarding
  include ActiveModel::Model
  include ActiveModel::Attributes

  # Basic Info
  attribute :registration_type, :string
  attribute :payee_type, :string
  attribute :payee_subtype, :string
  attribute :profile_type

  # Personal Info
  attribute :first_name, :string
  attribute :last_name, :string
  attribute :email, :string
  attribute :phone_number, :string
  attribute :gender, :string
  attribute :dob, :date
  attribute :ssn, :string

  # Entity Info
  attribute :entity_name, :string
  attribute :entity_email, :string
  attribute :ein, :string
  attribute :primary_contact_attributes, default: -> { {} }

  # Job Details
  attribute :job_start_date, :date
  attribute :job_end_date, :date
  attribute :work_location, :string

  # Union Configuration
  attribute :union_config, :string
  attribute :union_status, :string
  attribute :union_name, :string
  attribute :job_title, :string
  attribute :role_name, :string
  attribute :department, :string

  # Representatives
  attribute :has_agent, :boolean, default: false
  attribute :has_manager, :boolean, default: false
  attribute :agents, default: -> { [] }
  attribute :managers, default: -> { [] }

  # Child Trust
  attribute :child_trust, :string

  # Payment Info
  attribute :payment_rates, default: -> { [] }
  attribute :allowances, default: -> { [] }
  attribute :increments, default: -> { [] }

  # Documents
  attribute :documents, default: -> { {} }

  # Address
  attribute :payee_address
  attribute :loanout_address

  # Benefits
  attribute :benefits, :string

  def initialize(form_data = {})
    super()
    populate_from_form_data(form_data) if form_data.present?
  end

  def full_name
    return entity_name if entity_payee?

    [first_name, last_name].compact.join(' ').presence || 'N/A'
  end

  def primary_email
    email.presence || entity_email.presence || 'N/A'
  end

  def formatted_payee_type
    return payee_type if payee_subtype.blank?

    subtype_label = extract_label_from_field(payee_subtype)
    "#{payee_type} (#{subtype_label})"
  end

  def individual_payee?
    payee_type == 'employee' || profile_type_value == 'individual'
  end

  def entity_payee?
    payee_type == 'vendor_contractor' && profile_type_value == 'entity'
  end

  def formatted_address
    address_data = payee_address
    return 'N/A' unless address_data.is_a?(Hash) || address_data.respond_to?(:[])

    parts = [
      address_data['address_1'],
      address_data['address_2'],
      address_data['city'],
      address_data['state'],
      address_data['zip_code']
    ].compact.compact_blank

    parts.any? ? parts.join(', ') : 'N/A'
  end

  def masked_ssn
    return 'N/A' if ssn.blank?

    ssn
  end

  def union_configuration
    @union_config_data || {}
  end

  def selected_documents
    return [] unless documents.is_a?(Hash)

    documents.values.select { |doc| doc['is_selects_doc_name'] }
  end

  def representatives?
    has_agent || has_manager
  end

  def benefits
    return {} if attributes['benefits'].blank?
    return attributes['benefits'] if attributes['benefits'].is_a?(Hash)

    str = attributes['benefits'].to_s
    json_compatible = str.gsub('=>', ':')
    JSON.parse(json_compatible)
  rescue JSON::ParserError
    {}
  end

  private

  def populate_from_form_data(form_data)
    @union_config_data = form_data['union_config'] if form_data['union_config'].present?

    form_data.each do |key, value|
      send("#{key}=", value) if respond_to?("#{key}=")
    end
  end

  def extract_label_from_field(field)
    return 'N/A' if field.blank?
    return field unless field.is_a?(Hash) || field.respond_to?(:[])

    field['label'] || field['value'] || field[:label] || field[:value] || 'N/A'
  end

  def profile_type_value
    return 'N/A' if profile_type.blank?

    if profile_type.is_a?(Hash) || profile_type.respond_to?(:[])
      profile_type['value'] || profile_type[:value] || 'N/A'
    else
      profile_type.to_s
    end
  end
end
