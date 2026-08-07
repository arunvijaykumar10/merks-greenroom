json.id @payroll_reimbursement.id
json.reimbursement_type @payroll_reimbursement.reimbursement_type
json.description @payroll_reimbursement.description
json.amount @payroll_reimbursement.amount
json.cost_code @payroll_reimbursement.cost_code
json.class_code @payroll_reimbursement.class_code
json.document_url @payroll_reimbursement.document.attached? ? url_for(@payroll_reimbursement.document) : nil
