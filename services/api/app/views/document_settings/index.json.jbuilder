json.array! @available_documents do |doc|
  json.name doc[:name]
  json.doc_type doc[:doc_type]
  json.required doc[:required] if doc[:source] == :custom
  json.source doc[:source]
  json.id doc[:id] if doc[:id]
end
