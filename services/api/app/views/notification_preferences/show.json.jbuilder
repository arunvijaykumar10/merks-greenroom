json.status 'success'
json.data do
  json.id @preference.id
  json.settings @preference.settings
  json.created_at @preference.created_at
  json.updated_at @preference.updated_at
end
