if WorkLocation.none?
  work_location = WorkLocation.create!(
    name: 'New York Main Office',
    description: 'Main office location in New York'
  )

  Address.create!(
    addressable: work_location,
    address_type: 'primary',
    address_line_1: '630 Ninth Ave, Suite 401',
    city: 'New York',
    state: 'NY',
    zip_code: '10036',
    country: 'US',
    active_from: Time.current
  )

  Rails.logger.debug '✅ Created 1 work location with address.'
else
  Rails.logger.debug 'Work locations already exist - skipping.'
end
