json.status 'success'
json.message 'Representatives updated successfully'

json.data do
  json.representatives @engagement.representatives do |representative|
    json.partial! 'representatives/representative', representative: representative
  end
end
