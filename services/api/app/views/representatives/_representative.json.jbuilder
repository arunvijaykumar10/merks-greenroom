json.id                           representative.id
json.email                        representative.email
json.representative_type          representative.representative_type
json.authorized_to_act            representative.authorized_to_act
json.check_authorization_received representative.check_authorization_received
json.fee_rehearsal_percentage     representative.fee_rehearsal_percentage
json.fee_performance_percentage   representative.fee_performance_percentage
json.payee_id                     representative.payee_id
json.fein                         representative.payee.payable.business_profile.fein
json.onboarded                    representative.payee.onboarded

json.agency_name(
  representative.payee.payable.is_a?(ExternalCompanyMember) ? representative.payee.payable.business_profile.company_name : nil
)
