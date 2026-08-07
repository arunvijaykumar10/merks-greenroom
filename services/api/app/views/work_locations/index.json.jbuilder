json.array! @work_locations do |work_location|
  json.id work_location.id
  json.name work_location.name
  json.description work_location.description
  json.full_address work_location.full_address

  if work_location.address
    json.addresses [work_location.address] do |address|
      json.id address.id
      json.address_line_1 address.address_line_1
      json.address_line_2 address.address_line_2
      json.city address.city
      json.state address.state
      json.zip_code address.zip_code
      json.country address.country
    end
  else
    json.addresses []
  end
end
