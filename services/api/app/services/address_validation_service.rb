class AddressValidationService < BaseHttpService
  def initialize
    api_key = Rails.application.config.check_hq.api_key
    base_url = Rails.application.config.check_hq.base_url

    headers = {
      'Authorization' => "Bearer #{api_key}",
      'Content-Type' => 'application/json',
      'Accept' => 'application/json'
    }

    super(base_url, headers)
  end

  def validate_address(address_params)
    response = post('/addresses/validate', format_address_params(address_params))

    if response[:success]
      { success: true, data: response[:data] }
    else
      error_message = response[:status] == 400 ? 'Invalid address data' : 'Address validation failed'
      { success: false, error: error_message, details: response[:data] }
    end
  end

  private

  def format_address_params(params)
    {
      line1: params[:address_line_1] || params[:line1],
      line2: params[:address_line_2] || params[:line2],
      city: params[:city],
      state: params[:state],
      postal_code: params[:zip_code] || params[:postal_code],
      country: params[:country] || 'US'
    }.compact
  end
end
