FactoryBot.define do
  factory :document do
    association :documentable, factory: :company
    association :uploaded_by, factory: :user_profile
    document_category { 'company_signature' }
    document_type { 'primary_signature' }
    # version is set automatically by the model

    after(:build) do |document|
      document.file.attach(
        io: StringIO.new('test file content'),
        filename: 'test.pdf',
        content_type: 'application/pdf'
      )
    end

    trait :payee_tax_form do
      association :documentable, factory: :payee
      document_category { 'payee_tax_form' }
      document_type { 'w4_form' }
    end

    trait :company_signature do
      document_category { 'company_signature' }
      document_type { 'primary_signature' }
    end

    trait :payroll_bill do
      document_category { 'payroll_bill' }
      document_type { 'vendor_bill' }
    end

    trait :custom do
      document_type { 'custom' }
      title { 'Custom Document' }
    end
  end
end
