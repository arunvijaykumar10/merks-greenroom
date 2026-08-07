json.array! @increments do |increment|
  json.id increment.id
  json.increment_type increment.increment_type
  json.description increment.description
  json.rate increment.rate
  json.units increment.units
  json.amount increment.amount
  json.class_code increment.class_code
  json.cost_code increment.cost_code
end
