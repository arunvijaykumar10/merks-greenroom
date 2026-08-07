json.admins @members do |member|
  json.id member.id
  json.active member.active
  json.profile do
    json.id member.profile.id
    json.email member.profile.email
    json.first_name member.profile.first_name
    json.last_name member.profile.last_name
    json.phone_number member.profile.phone_no
  end
  json.access_role do
    json.id member.access_role.id
    json.role_type member.access_role.role_type
    json.name member.access_role.name
  end
end
