class CheckHqWorkplaceService < CheckHqBaseService
  def get_workplaces(company_id)
    response = get('/workplaces', { company: company_id })
    if response[:success]
      { success: true, data: response[:data] }
    else
      { success: false, error: 'Workplace fetch failed', details: response[:data] }
    end
  end

  def create_workplace(company_ext_id, workplace_data)
    payload = {
      company: company_ext_id,
      name: workplace_data[:name],
      address: {
        line1: workplace_data[:address][:line1],
        line2: workplace_data[:address][:line2],
        city: workplace_data[:address][:city],
        state: workplace_data[:address][:state],
        postal_code: workplace_data[:address][:postal_code]
      },
      active: workplace_data.fetch(:active, true)
    }

    payload[:metadata] = workplace_data[:metadata] if workplace_data[:metadata]

    response = post('/workplaces', payload)
    raise StandardError, "Check HQ workplace creation failed: #{response[:data]['message'] || 'Unknown error'}" unless response[:success] || response[:status] == 201 || response[:status] == 200

    response[:data]
  end
end
