json.array! @salary_adjustment_types do |type|
  json.id type.id
  json.name type.name
  json.code type.code
  json.category type.category
  json.active type.active
end
