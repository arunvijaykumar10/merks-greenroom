json.notifications do
  json.array! @notifications do |notification|
    json.extract! notification, :id, :message, :notification_type, :company_id, :read_at, :created_at, :updated_at
  end
end

json.pagination do
  json.page @pagy.page
  json.pages @pagy.pages
  json.count @pagy.count
  json.limit @pagy.limit
  json.next @pagy.next
  json.prev @pagy.prev
end
