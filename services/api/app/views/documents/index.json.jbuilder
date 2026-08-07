json.array! @documents do |document|
  json.document_category document.document_category
  json.document_type document.document_type
  json.title document.title
  json.signed_at document.signed_at
  json.uploaded_by do
    if document.uploaded_by
      json.id document.uploaded_by.id
      json.name document.uploaded_by.full_name
    end
  end
  json.file_url document.file.attached? ? url_for(document.file) : nil
  json.created_at document.created_at
  json.updated_at document.updated_at
  json.extract! document, *document.attributes.keys
end
