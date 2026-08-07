json.id @work_location.id
json.name @work_location.name
json.description @work_location.description
json.full_address @work_location.full_address

if @work_location.address
  json.address do
    json.id @work_location.address.id
    json.address_line_1 @work_location.address.address_line_1
    json.address_line_2 @work_location.address.address_line_2
    json.city @work_location.address.city
    json.state @work_location.address.state
    json.zip_code @work_location.address.zip_code
    json.country @work_location.address.country
  end
else
  json.address nil
end
