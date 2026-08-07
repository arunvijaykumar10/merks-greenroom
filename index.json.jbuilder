json.array! @notifications do |notification|
  json.id notification.id
  json.message notification.message
  json.read_at notification.read_at
  json.created_at notification.created_at
end