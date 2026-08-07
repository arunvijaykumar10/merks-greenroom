json.status 'success'
json.message 'Representative retrieved successfully'

json.data do
  json.representative do
    json.partial! 'representatives/representative', representative: @representative
  end
end
