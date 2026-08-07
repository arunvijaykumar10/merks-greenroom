json.array! @vendor_bills do |bill|
  json.id bill.id
  json.total_pay bill.total_pay
  json.adjustments bill.adjustments
  json.reimbursements bill.reimbursements
  json.net_amount bill.net_amount
  json.code bill.code
  json.description bill.description
  json.vendor do
    json.id bill.vendor.id
    json.name bill.vendor.name
    json.vendor_category bill.vendor.vendor_category
  end
end
