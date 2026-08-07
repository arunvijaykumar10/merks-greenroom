json.status 'success'
json.message 'Company details retrieved successfully'

json.data do
  json.company do
    json.extract! @company, :id, :name, :code, :fein, :has_class_codes, :phone, :signature_type, :company_type,
                  :company_sub_type, :approved, :suspended, :created_at, :updated_at, :onboarded, :production_end_date, :ext_api_id, :bank_authorized, :filing_authorized,
                  :union_transition_status, :union_transition_target, :union_transition_started_at, :effective_start_date

    json.signature_url rails_blob_url(@company.signature) if @company.signature&.attached?

    json.secondary_signature_url rails_blob_url(@company.secondary_signature) if @company.secondary_signature&.attached?

    json.addresses @company.addresses do |address|
      json.extract! address, :id, :address_type, :address_line_1, :address_line_2, :city, :state, :zip_code, :country,
                    :active_from, :active_until
    end

    if policy(@company).show_configs?
      if @company.bank_config
        json.bank_config do
          json.extract! @company.bank_config, :id, :bank_name, :routing_number_ach, :routing_number_wire,
                        :account_number, :authorized, :account_type, :approved, :active, :filling_status, :ext_api_id_ach, :ext_api_id_wire, :default_method
        end
      end

      if @company.company_union_configuration.exists?(active: true)
        json.union_configs @company.company_union_configuration.where(active: true) do |union_config|
          json.extract! union_config, :id, :union_type, :union_name, :agreement_type, :agreement_type_level, :agreement_type_configuration,
                        :active, :approved, :filling_status, :created_at, :updated_at
          json.union_association_id Union.find_by(name: union_config.union_name)&.id if union_config.union_name.present?
        end
      end

      if @company.payroll_config
        json.payroll_config do
          json.extract! @company.payroll_config, :id, :frequency, :period, :start_date, :check_start_number, :approved,
                        :filling_status, :check_delivery_preference
        end
      end

      if @company.company_cost_code_config
        json.company_cost_codes @company.company_cost_code_config.data do |cost_code|
          json.partial! 'cost_codes/cost_code', cost_code: cost_code
        end
        json.company_cost_code_type @company.company_cost_code_config.code_type
      end

      json.tax_filings @company.tax_filings do |tax_filing|
        json.extract! tax_filing, :id, :filing_type, :filing_data, :created_at, :updated_at
      end

      json.company_tax_parameters @company.company_tax_parameters do |tax_param|
        json.extract! tax_param, :id, :ext_api_id, :tax_param_details, :tax_param_value, :created_at, :updated_at
      end

    end
  end
end
