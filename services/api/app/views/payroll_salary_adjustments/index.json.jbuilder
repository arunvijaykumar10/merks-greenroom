json.status 'success'
json.data @salary_adjustments do |adjustment|
  json.partial! 'adjustment', adjustment: adjustment
end
