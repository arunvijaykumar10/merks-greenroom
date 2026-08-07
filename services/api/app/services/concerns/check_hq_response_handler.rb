module CheckHqResponseHandler
  def handle_check_hq_response(response, entity_type, action)
    if response[:success]
      response[:data]
    else
      error_details = response[:data]['error'] || response[:data]
      error_message = error_details['message'] || 'Unknown error'

      if error_details['input_errors']
        field_errors = error_details['input_errors'].map { |err| "#{err['field']}: #{err['message']}" }
        error_message += " (#{field_errors.join(', ')})"
      end

      raise StandardError, "Check HQ #{entity_type} #{action} failed: #{error_message}"
    end
  end

  def format_date(date)
    return nil unless date

    date.respond_to?(:strftime) ? date.strftime('%Y-%m-%d') : date
  end

  def format_ssn(ssn)
    return nil unless ssn

    ssn.to_s.gsub(/\D/, '')
  end
end
