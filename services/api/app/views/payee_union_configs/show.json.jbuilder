json.status 'success'
json.message @message if @message.present?

json.payee_union_config do
  json.id @payee_union_config.id
  json.internal_payee_engagement_id @payee_union_config.internal_payee_engagement_id
  json.union_association_id @payee_union_config.union_association_id
  json.is_union_member @payee_union_config.is_union_member
  json.effective_start_date @payee_union_config.effective_start_date
  json.effective_end_date @payee_union_config.effective_end_date
  json.department @payee_union_config.department
  json.role @payee_union_config.role
  json.job_title_id @payee_union_config.job_title_id
  json.created_at @payee_union_config.created_at
  json.updated_at @payee_union_config.updated_at

  if @payee_union_config.union_association.present?
    json.union do
      json.id @payee_union_config.union_association.id
      json.union_name @payee_union_config.union_association.name
    end
  end
end
