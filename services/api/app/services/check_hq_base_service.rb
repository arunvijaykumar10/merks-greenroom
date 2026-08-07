# frozen_string_literal: true

class CheckHqBaseService < BaseHttpService
  include CheckHqResponseHandler

  def initialize
    super(check_hq_base_url, check_hq_headers)
  end

  private

  def check_hq_base_url
    Rails.application.config.check_hq.base_url
  end

  def check_hq_headers
    {
      'Authorization' => "Bearer #{check_hq_api_key}",
      'Content-Type' => 'application/json',
      'Accept' => 'application/json'
    }
  end

  def check_hq_api_key
    Rails.application.config.check_hq.api_key
  end
end
