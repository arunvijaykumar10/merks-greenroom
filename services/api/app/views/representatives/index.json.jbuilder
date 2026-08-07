json.status 'success'
json.message 'Representatives retrieved successfully'

json.data do
  json.representatives @representatives do |representative|
    json.partial! 'representatives/representative', representative: representative
  end
end
