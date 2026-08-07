FactoryBot.define do
  factory :document_setting do
    association :company
    name { 'Union Authorization' }
    doc_type { 'union_auth' }
    required { true }
  end
end
