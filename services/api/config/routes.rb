Rails.application.routes.draw do
  # =============================================================================
  # GREENROOM THEATRICAL PAYROLL SYSTEM - API ROUTES
  # =============================================================================
  # Rails 8.0.2 API routes for theatrical production payroll management
  # Supports employees (W-2), contractors (1099-NEC), vendors (1099-MISC), loan-outs
  # Multi-union support with AEA/IATSE compliance
  # =============================================================================

  # Root route for API information
  root 'rails/health#show'
  get 'up', to: 'rails/health#show', as: :rails_health_check
  # -----------------------------------------------------------------------------
  # AUTHENTICATION & USER MANAGEMENT
  # -----------------------------------------------------------------------------
  # AWS Cognito integration with JWT tokens
  resources :user_profiles, controller: 'user_profiles' do
    collection do
      get :me, to: 'user_profiles#me' # Current user profile
      get :existing_user, to: 'user_profiles#existing_user' # Cross-company user search
      get 'all/payees', to: 'user_profiles#all_payees' # Global payee search
      get 'all/audit_logs', to: 'user_profiles#all_audit_logs' # System audit logs
      get 'all/payrolls', to: 'user_profiles#all_payroll_runs'
      get 'email/search', to: 'user_profiles#search_by_email'
    end
  end

  resources :business_profiles, controller: 'business_profiles' do
    collection do
      get :existing_user, to: 'business_profiles#existing_user' # Cross-company business search
    end
  end

  resources :user_invitations, path: 'users/invite', only: %i[index create show update], controller: 'user_invitations' do
    collection do
      patch :skip, to: 'user_invitations#skip'
    end
  end
  resources :emails, only: [:create], controller: 'emails'
  resources :access_roles, only: %i[index show update], controller: 'access_roles'
  resources :existing_payees, only: %i[index update], controller: 'existing_payees' do
    collection do
      get 'representatives', to: 'existing_payees#existing_representatives'
      get 'profile/fetch', to: 'existing_payees#fetch_profile'
      get 'email/black_listed', to: 'existing_payees#email_lists'
    end
  end
  # -----------------------------------------------------------------------------
  # COMPANY MANAGEMENT
  # -----------------------------------------------------------------------------
  # Multi-tenant company structure with onboarding pipeline
  resources :companies, controller: 'companies' do
    # Company status and review workflow
    member do
      post 'review/submit', to: 'companies#submit_for_review'
      post 'status/sync', to: 'companies#sync_status'
      patch 'change/activation', to: 'companies#update_activation'
      get 'review/status', to: 'companies#review_status'
      get :timeline, to: 'companies#timeline'
      post 'union_transitions/complete', to: 'companies#resolve_union_transition'
    end

    # Company configuration
    resource :bank_config, controller: 'bank_configs'
    resource :payroll_config, controller: 'payroll_configs'
    resources :company_union_configurations, controller: 'company_union_configurations'
    resources :company_cost_code_configs, controller: 'company_cost_code_configs' do
      collection do
        post 'file/upload', to: 'company_cost_code_configs#upload'
        post 'boilerplate/apply', to: 'company_cost_code_configs#set_boilerplate'
        get 'company/download', to: 'company_cost_code_configs#download_company'
      end
    end

    # Union transition acknowledgments
    resources :union_transition_acknowledgments, only: [:index] do
      member do
        patch :acknowledge, to: 'union_transition_acknowledgments#acknowledge'
      end
    end

    resources :bank_authorizations, only: [:create]
    resources :filing_authorizations, only: [:create]

    resources :company_work_locations, controller: 'company_work_locations'
    resources :company_members, controller: 'company_members' do
      collection do
        get 'admin/company', to: 'company_members#company_admin'
      end
      member do
        patch 'status/activate', to: 'company_members#activate'
        patch 'status/deactivate', to: 'company_members#deactivate'
      end
    end
    resources :onboarding_stages, only: %i[index show update], controller: 'onboarding_stages'

    # ==========================================================================
    # PAYROLL PROCESSING SYSTEM
    # ==========================================================================
    # Core payroll runs with status workflow: draft → pending → processing → paid
    resources :payroll_runs, controller: 'payroll_runs' do
      collection do
        post 'off_cycle', to: 'payroll_runs#create_off_cycle'
        get 'off_cycle/available_periods', to: 'payroll_runs#available_periods_for_off_cycle'
        get 'off_cycle/available_employees', to: 'payroll_runs#available_employees_for_off_cycle'
      end
      get 'new', to: 'payroll_runs#new', on: :collection

      # Payroll run status and workflow management
      member do
        get 'status', to: 'payroll_runs#status'
        get 'payees', to: 'payroll_runs#payees'
        get 'payroll/employees', to: 'payroll_runs#payroll_employees'
        get 'correction/info', to: 'payroll_runs#correction_info'
        post 'payroll/process', to: 'payroll_runs#process_payroll' # For amendment payroll

        # Status transitions (role-based access)
        patch 'status/approve', to: 'payroll_runs#approve'
        patch 'status/cancel', to: 'payroll_runs#cancel'
        patch 'approval/submit', to: 'payroll_runs#submit_for_approval'      # Admin → Super Admin
        patch 'processing/start', to: 'payroll_runs#start_processing'        # Super Admin starts
        patch 'payment/paid', to: 'payroll_runs#mark_as_paid' # Super Admin completes
        patch 'payment/partially_paid', to: 'payroll_runs#mark_as_partially_paid'
      end

      # -----------------------------------------------------------------------
      # PAYROLL EMPLOYEES & COMPONENTS
      # -----------------------------------------------------------------------
      # Employee payroll with nested wage components
      resources :payroll_employees, path: 'payroll/employees', controller: 'payroll_employees' do
        collection do
          post :bulk, to: 'payroll_employees#bulk' # Bulk create/update/delete
        end

        # Employee wage components (all support bulk operations)
        resources :payroll_allowances, path: 'allowances', controller: 'payroll_allowances' do
          collection { post :bulk, to: 'payroll_allowances#bulk' }
        end
        resources :payroll_increments, path: 'increments', controller: 'payroll_increments' do
          collection { post :bulk, to: 'payroll_increments#bulk' }
        end
        resources :payroll_deductions, path: 'deductions', controller: 'payroll_deductions' do
          collection { post :bulk, to: 'payroll_deductions#bulk' }
        end
        resources :payroll_salary_adjustments, path: 'salary_adjustments', controller: 'payroll_salary_adjustments' do
          collection { post :bulk, to: 'payroll_salary_adjustments#bulk' }
        end
        resources :payroll_reimbursements, path: 'reimbursements', controller: 'payroll_reimbursements' do
          collection { post :bulk, to: 'payroll_reimbursements#bulk' }
        end
      end

      # -----------------------------------------------------------------------
      # PAYROLL LINE ITEMS
      # -----------------------------------------------------------------------
      # Unified payroll line items (employees, third parties, one-time payees)
      resources :payroll_line_items, only: %i[index show], controller: 'payroll_line_items' do
        collection do
          post 'data/populate', to: 'payroll_line_items#populate_data' # CheckHQ sync & data population
          patch 'status/paid/bulk', to: 'payroll_line_items#bulk_update_paid' # Bulk mark as paid
        end
        member do
          patch 'status/paid', to: 'payroll_line_items#update_paid_status'
        end
      end

      # -----------------------------------------------------------------------
      # THIRD PARTIES (Agents, Managers, Contractors, Vendors)
      # -----------------------------------------------------------------------
      resources :third_parties, controller: 'payroll_third_parties' do
        collection do
          post 'party/add', to: 'payroll_third_parties#add_third_party'
          post 'operations/bulk', to: 'payroll_third_parties#bulk'
        end
        resources :payroll_reimbursements, path: 'reimbursements', controller: 'payroll_reimbursements' do
          collection { post :bulk, to: 'payroll_reimbursements#bulk' }
        end
      end

      # -----------------------------------------------------------------------
      # ONE-TIME PAYEES
      # -----------------------------------------------------------------------
      resources :payroll_one_time_payees, path: 'payroll/one_time_payees', controller: 'payroll_one_time_payees' do
        collection { post :bulk, to: 'payroll_one_time_payees#bulk' }
      end

      # -----------------------------------------------------------------------
      # AVAILABLE PAYEES
      # -----------------------------------------------------------------------
      resources :available_payees, only: [], controller: 'available_payees' do
        collection do
          get 'types/employees', to: 'available_payees#employees'
          get 'types/third_parties', to: 'available_payees#third_parties'
        end
      end

      # -----------------------------------------------------------------------
      # PAYROLL SUMMARIES & REPORTING
      # -----------------------------------------------------------------------
      resource :payroll_summary, path: 'summary/payroll', only: %i[show create], controller: 'payroll_summaries'
      resource :union_summary, path: 'summary/union', only: %i[show update], controller: 'union_summaries'
      resource :overall_summary, path: 'summary/overall', only: [:show], controller: 'overall_summaries'

      # Reference data for payroll processing
      resources :salary_adjustment_categories, only: [:index], controller: 'salary_adjustment_categories'
      resources :tax_withholdings, only: [:index], controller: 'tax_withholdings'
    end

    # -------------------------------------------------------------------------
    # COMPANY REPORTS
    # -------------------------------------------------------------------------
    resources :reports, only: [], controller: 'reports' do
      collection do
        get 'types/consolidated', to: 'reports#consolidated'
        get 'types/line_items', to: 'reports#line_items'
        get 'types/union', to: 'reports#union_reports'
        get 'types/payroll_runs', to: 'reports#payroll_runs'
        get 'types/company_taxes', to: 'reports#company_taxes'
      end
    end

    # -------------------------------------------------------------------------
    # COMPANY-SCOPED RESOURCES
    # -------------------------------------------------------------------------
    resources :addresses, controller: 'addresses'
    resources :payee_onboarding, only: %i[create show update], controller: 'payee_onboarding'
    resources :document_settings, path: 'document/settings', controller: 'document_settings'
    resources :tax_filings, path: 'tax/filings', controller: 'tax_filings' do
      collection { put :upsert, to: 'tax_filings#upsert' }
    end
    resources :irs_tax_filings, only: [:index], controller: 'irs_tax_filings'
    resources :company_tax_parameters, only: %i[index show], controller: 'company_tax_parameters' do
      collection { patch :update, to: 'company_tax_parameters#bulk_update' }
    end
    resources :payroll_history, only: [:index], controller: 'payroll_history'

    # Company documents (polymorphic)
    resources :documents, controller: 'documents', defaults: { documentable_type: 'Company' } do
      collection do
        post 'reports', to: 'documents#generate_report'
        get 'reports', to: 'documents#report_history'
      end
      member do
        get :pdf, to: 'documents#export_pdf'
        get :csv, to: 'documents#export_csv'
      end
    end

    # -------------------------------------------------------------------------
    # PAYEE MANAGEMENT
    # -------------------------------------------------------------------------
    # Multi-type payees: employees, contractors, loan-outs, vendors
    resources :payees, controller: 'payees' do
      # Payee communication
      member do
        post 'alerts/onboarding', to: 'payees#send_self_onboarding_alert'
        post 'onboarding/complete', to: 'payees#send_manual_onboarding_complete'
        post 'messages', to: 'payees#send_custom_message'
      end

      # Payee core configuration
      resource :tax_profile, controller: 'tax_profiles'                    # W-4/W-9 data
      resource :payment_config, controller: 'payment_configs'              # Bank/payment info
      resource :internal_payee_engagement, controller: 'internal_payee_engagements' # Union config

      # Payee components and configuration
      resources :payee_union_configs, path: 'union_configs', controller: 'payee_union_configs'
      resources :payee_child_trust_configs, path: 'child_trust_configs', controller: 'payee_child_trust_configs' do
        member { patch 'payment_config', to: 'payee_child_trust_configs#update_payment_config' }
      end
      resources :payee_pay_rates, path: 'pay_rates', controller: 'payee_pay_rates'
      resources :payee_adjustments, path: 'adjustments', controller: 'payee_adjustments'

      # Representatives (agents/managers)
      resources :representatives, controller: 'representatives' do
        collection { patch :update, to: 'representatives#update_collection' }
      end

      # Payee communication logs
      resources :email_logs, only: %i[index show], controller: 'email_logs' do
        member { delete :revoke, to: 'email_logs#revoke' }
      end

      # Payee documents (polymorphic)
      resources :documents, controller: 'documents', defaults: { documentable_type: 'Payee' }

      # Payee onboarding stages
      resources :onboarding_stages, only: %i[index show update], controller: 'onboarding_stages' do
        member { patch 'status/skip', to: 'onboarding_stages#skip' }
      end
    end
  end

  # =============================================================================
  # ADMIN & SYSTEM MANAGEMENT
  # =============================================================================
  # Super admin resources for system management
  resources :company_reviews, only: %i[index show update], controller: 'company_reviews' do
    member do
      patch 'status/start', to: 'company_reviews#start_review'
      patch 'status/approve', to: 'company_reviews#approve'
      patch 'status/changes', to: 'company_reviews#request_changes'
    end
  end
  resources :audit_logs, only: %i[index show], controller: 'audit_logs'

  # =============================================================================
  # REFERENCE DATA & LOOKUPS
  # =============================================================================
  # System-wide reference data
  resources :unions, only: %i[index show], controller: 'unions'
  resources :work_locations, only: %i[index show], controller: 'work_locations' do
    resources :payees, only: [:update], controller: 'payees'
  end
  resources :salary_adjustment_categories, only: %i[index show], controller: 'salary_adjustment_categories'
  resources :vendors, controller: 'vendors'
  resources :tax_profiles, only: [:update], controller: 'tax_profiles'

  # =============================================================================
  # FILE OPERATIONS & EXPORTS
  # =============================================================================
  # File upload and document generation
  post 'uploads/urls/presigned', to: 'uploads#presigned_url'

  # PDF export system
  namespace :pdf do
    resources :payees, only: [] do
      collection do
        post :export, to: 'pdf#export_payees'
      end
    end
  end

  resource :session, only: %i[new create destroy], controller: 'sessions' do
    collection do
      get 'companies/list', to: 'sessions#list_companies'
      post 'company/set', to: 'sessions#set_company'
      get 'company/current', to: 'sessions#current_company'
    end
  end

  resource :notification_preferences, only: %i[show update]

  resources :notifications, only: [:index], controller: 'notifications' do
    member do
      post 'status/read', to: 'notifications#mark_as_read'
    end
    collection do
      post 'status/read_all', to: 'notifications#mark_all_as_read'
    end
  end

  # =============================================================================
  # GLOBAL ENDPOINTS
  # =============================================================================
  # Cross-company and system-wide endpoints
  get 'reports/companies/all', to: 'reports#all_companies_reports'
  get 'payroll_runs/all', to: 'payroll_history#all_payroll_runs'
  get 'cost_codes/boilerplate/download', to: 'company_cost_code_configs#download_boilerplate'
  post 'register', to: 'user_registrations#register'
  get 'roles/admin', to: 'access_roles#admin_roles'
  get 'roles/employee', to: 'access_roles#employee_roles'
  # Email services
  post 'emails/password/reset', to: 'emails#password_reset'

  # Company validation
  post 'companies/fein/validate', to: 'companies#validate_fein'

  # =============================================================================
  # REAL-TIME COMMUNICATION
  # =============================================================================
  # WebSocket support for real-time features
  mount ActionCable.server => '/cable'
end
