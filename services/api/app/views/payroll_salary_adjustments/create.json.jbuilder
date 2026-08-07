json.status 'success'
json.data do
  json.partial! 'adjustment', adjustment: @salary_adjustment
end
