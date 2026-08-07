json.array! @payroll_reimbursements do |reimbursement|
  json.id reimbursement.id
  json.reimbursement_type reimbursement.reimbursement_type
  json.description reimbursement.description
  json.amount reimbursement.amount
  json.cost_code reimbursement.cost_code
  json.class_code reimbursement.class_code
  json.document_url reimbursement.document.attached? ? url_for(reimbursement.document) : nil
end
