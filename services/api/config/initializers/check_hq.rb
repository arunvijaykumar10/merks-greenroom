Rails.application.configure do
  # Check HQ API configuration
  config.check_hq = ActiveSupport::OrderedOptions.new
  config.check_hq.api_key = ENV['CHECK_HQ_API_KEY'] || '2O7Drh3U43P2CJk2yIl3Su7kd95rqeVCmBz42Qii'
  config.check_hq.base_url = ENV['CHECK_HQ_BASE_URL'] || 'https://sandbox.checkhq.com'
end
