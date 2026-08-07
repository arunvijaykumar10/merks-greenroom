class CompanyWorkplaceService
  def self.assign_seeded_workplace(company, check_hq_company_id)
    seeded_work_location = WorkLocation.first
    return unless seeded_work_location

    company.update!(work_location_ids: [seeded_work_location.id])

    return unless seeded_work_location.address

    workplace_service = CheckHqWorkplaceService.new
    work_address = seeded_work_location.address
    workplace_data = {
      name: seeded_work_location.name,
      address: {
        line1: work_address.address_line_1,
        line2: work_address.address_line_2,
        city: work_address.city,
        state: work_address.state,
        postal_code: work_address.zip_code
      }
    }
    workplace_result = workplace_service.create_workplace(check_hq_company_id, workplace_data)

    CompanyWorkLocation.create!(
      company: company,
      work_location: seeded_work_location,
      ext_api_id: workplace_result['id']
    )
  end
end
