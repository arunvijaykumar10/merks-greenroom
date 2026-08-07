module AddressValidation
  extend ActiveSupport::Concern

  private

  def validate_addresses(addresses_attributes)
    return true unless addresses_attributes&.any?

    validation_service = AddressValidationService.new
    addresses_attributes.all? do |address_attrs|
      next true if address_attrs[:_destroy] == '1'

      result = validation_service.validate_address(address_attrs)
      if result[:success]
        true
      else
        @address_validation_errors = ["Address validation failed: #{result[:error]}"]
        false
      end
    end
  end

  def validate_address(address_params)
    validation_service = AddressValidationService.new
    result = validation_service.validate_address(address_params)

    return if result[:success]

    render json: {
      status: 'error',
      message: "Address validation failed: #{result[:error]}",
      details: result[:details]
    }, status: :unprocessable_content
    raise ActiveRecord::Rollback
  end

  def render_address_validation_errors
    @errors = @address_validation_errors
    render :error, status: :unprocessable_content
  end
end
