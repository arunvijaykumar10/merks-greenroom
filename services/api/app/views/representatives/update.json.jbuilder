json.status 'success'
json.message 'Representative updated successfully'

json.data do
  json.representative do
    json.partial! 'representatives/representative', representative: @representative
  end
end
