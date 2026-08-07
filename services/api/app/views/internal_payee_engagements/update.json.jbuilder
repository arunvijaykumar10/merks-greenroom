json.status 'success'
json.message 'Internal payee engagement updated successfully'

json.data do
  json.internal_payee_engagement do
    json.partial! 'internal_payee_engagements/internal_payee_engagement',
                  internal_payee_engagement: @internal_payee_engagement
  end
end
