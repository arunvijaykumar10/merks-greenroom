class TaxFieldValidator
  # Allowed fields by payee type (fields that can be updated)
  ALLOWED_FIELDS = {
    'employee' => %i[w4_data state_data ny_state_data],
    'loanout' => %i[w9_data],
    'vendor' => %i[w9_data],
    'contractor' => %i[w9_data]
  }.freeze

  # All possible fields by payee type
  FIELD_REQUIREMENTS = {
    'employee' => {
      w4_data: %i[
        filing_status multiple_jobs dependents_amount other_income deductions
        federal_additional_withholding
      ],
      state_data: %i[
        res_state_code state_filing_status state_additional_withholding
        state_reduced_withholding withholding_code total_allowances additional_deductions
      ],
      ny_state_data: %i[
        ny_filing_status ny_allowances ny_additional_withholding nyc_allowances nyc_additional_withholding
      ]
    },
    'loanout' => {
      w9_data: %i[
        name federal_tax_classification exempt_payee_code fatca_exemption_code
      ]
    },
    'vendor' => {
      w9_data: %i[
        name federal_tax_classification exempt_payee_code fatca_exemption_code
      ]
    },
    'contractor' => {
      w9_data: %i[
        name federal_tax_classification exempt_payee_code fatca_exemption_code
      ]
    }
  }.freeze

  # Only required fields by payee type
  REQUIRED_FIELDS = {
    'employee' => {
      w4_data: %i[filing_status],
      state_data: %i[res_state_code]
    },
    'loanout' => {
      w9_data: %i[name federal_tax_classification]
    },
    'vendor' => {
      w9_data: %i[name federal_tax_classification]
    },
    'contractor' => {
      w9_data: %i[name federal_tax_classification]
    }
  }.freeze

  def initialize(record, payee_type)
    @record = record
    @payee_type = payee_type
  end

  def validate!
    validate_allowed_fields
    validate_required_fields
    validate_ny_state_data if ny_state_data_present?
  end

  def validate_required_fields
    required_fields.each do |field, keys|
      keys.each do |key|
        next if field_data(field).key?(key.to_s)

        @record.errors.add(field, "is missing required key: #{key}")
      end
    end
  end

  def validate_allowed_fields
    field_requirements = FIELD_REQUIREMENTS[@payee_type] || {}

    field_requirements.each do |field, allowed_keys|
      data = field_data(field)
      next if data.empty?

      data.each_key do |key|
        @record.errors.add(field, "contains invalid key: #{key}") unless allowed_keys.include?(key.to_sym)
      end
    end

    # Check for completely disallowed fields
    allowed_fields = field_requirements.keys
    tax_fields = @record.attributes.keys.select { |attr| attr.end_with?('_data') }.map(&:to_sym)

    (tax_fields - allowed_fields).each do |field|
      data = field_data(field)
      next if data.empty?

      @record.errors.add(field, "is not allowed for #{@payee_type}")
    end
  end

  def validate_ny_state_data
    %i[ny_filing_status ny_allowances].each do |key|
      next if field_data(:ny_state_data).key?(key.to_s)

      @record.errors.add(:ny_state_data, "is missing required key: #{key}")
    end
  end

  def ny_state_data_present?
    @payee_type == 'employee' && !field_data(:ny_state_data).empty?
  end

  private

  def required_fields
    REQUIRED_FIELDS[@payee_type] || {}
  end

  def field_data(field)
    case field
    when :w4_data then @record.w4_data
    when :state_data then @record.state_data
    when :ny_state_data then @record.ny_state_data
    when :w9_data then @record.w9_data
    else
      {}
    end || {}
  end
end
