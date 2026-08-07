class BaseHttpService
  def initialize(base_url, headers = {})
    @base_url = base_url
    @default_headers = headers
  end

  def get(path, params = {})
    request(:get, path, params)
  end

  def post(path, body = {})
    request(:post, path, body)
  end

  def put(path, body = {})
    request(:put, path, body)
  end

  def patch(path, body = {})
    request(:patch, path, body)
  end

  def delete(path)
    request(:delete, path)
  end

  private

  def request(method, path, data = {})
    response = connection.send(method, path) do |req|
      @default_headers.each { |key, value| req.headers[key] = value }

      case method
      when :get
        req.params = data
      else
        req.body = data.to_json if data.present?
      end
    end

    handle_response(response)
  end

  def connection
    @connection ||= Faraday.new(url: @base_url) do |faraday|
      faraday.request :json
      faraday.response :json
      faraday.adapter Faraday.default_adapter
    end
  end

  def handle_response(response)
    {
      success: response.success?,
      status: response.status,
      data: response.body,
      headers: response.headers
    }
  end
end
