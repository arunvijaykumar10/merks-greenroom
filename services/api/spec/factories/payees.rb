FactoryBot.define do
  factory :payee do
    payee_type { 'employee' }
    association :payable, factory: :company_member
    association :work_location, factory: :work_location
    i9_data { payee_type == 'employee' ? { 'employee_name' => JOHN_DOE } : {} }

    trait :employee do
      payee_type { 'employee' }
      association :payable, factory: :company_member
      i9_data { { 'employee_name' => JOHN_DOE } }
    end

    trait :loanout do
      payee_type { 'loanout' }
      association :payable, factory: :external_company_member
      i9_data { {} }
    end

    trait :vendor do
      payee_type { 'vendor' }
      association :payable, factory: :external_company_member
      i9_data { {} }
    end

    trait :contractor do
      payee_type { 'contractor' }
      association :payable, factory: :external_company_member
      i9_data { {} }
    end

    trait :with_i9_data do
      i9_data { { 'employee_name' => JOHN_DOE } }
    end

    trait :complete_employee do
      employee
      i9_data { { 'document_number' => '123456', 'document_issuing_authority' => 'DHS', 'not_expired' => 'true' } }
      after(:create) do |payee|
        # Create user profile with all required fields and address
        user_profile = payee.payable.profile
        user_profile.update!(
          first_name: 'John', last_name: 'Doe', email: Faker::Internet.unique.email,
          ssn: '123-45-6789', gender: 'male', phone_no: Faker::Number.number(digits: 10).to_s
        )
        create(:address, addressable: user_profile, address_type: 'primary')

        # Create engagement with required fields
        engagement = create(:internal_payee_engagement, payee: payee)
        job_title = create(:access_role, name: 'Employee')
        create(:payee_union_config, internal_payee_engagement: engagement, job_title_id: job_title.id)
        create(:payee_pay_rate, internal_payee_engagement: engagement)

        # Create complete tax profile and payment config
        create(:tax_profile, :employee_complete, payee: payee)
        create(:payment_config, paymentable: payee)
        create(:document, :payee_tax_form, documentable: payee, document_type: 'w4_form')
        create(:document, :payee_tax_form, documentable: payee, document_type: 'i9_form')
        payee.validation_document.attach(
          io: StringIO.new('test'),
          filename: 'validation.pdf',
          content_type: 'application/pdf'
        )
        payee.check_and_update_onboarded_status
      end
    end

    trait :complete_loanout do
      loanout
      after(:create) do |payee|
        # Create business profile with all required fields and address
        business_profile = payee.payable.business_profile
        business_profile.update!(company_name: 'Test Corp', fein: '12-3456789', email: Faker::Internet.unique.email)
        create(:address, addressable: business_profile, address_type: 'primary')

        create(:tax_profile, :loanout_complete, payee: payee)
        create(:payment_config, paymentable: payee)
        create(:document, :payee_tax_form, documentable: payee, document_type: 'w9_form')
        payee.check_and_update_onboarded_status
      end
    end

    trait :complete_vendor do
      vendor
      after(:create) do |payee|
        # Create business profile with all required fields and address
        business_profile = payee.payable.business_profile
        business_profile.update!(company_name: 'Test Vendor', fein: '98-7654321', email: Faker::Internet.unique.email)
        create(:address, addressable: business_profile, address_type: 'primary')

        create(:tax_profile, :vendor_complete, payee: payee)
        create(:payment_config, paymentable: payee)
        create(:document, :payee_tax_form, documentable: payee, document_type: 'w9_form')
        payee.check_and_update_onboarded_status
      end
    end

    trait :complete_contractor do
      contractor
      after(:create) do |payee|
        # Create business profile with all required fields and address
        business_profile = payee.payable.business_profile
        business_profile.update!(company_name: 'Test Contractor', fein: '11-2233445', email: Faker::Internet.unique.email)
        create(:address, addressable: business_profile, address_type: 'primary')

        create(:tax_profile, :contractor_complete, payee: payee)
        create(:payment_config, paymentable: payee)
        create(:document, :payee_tax_form, documentable: payee, document_type: 'w9_form')
        payee.check_and_update_onboarded_status
      end
    end
  end
end
