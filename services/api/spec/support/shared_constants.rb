Object.class_eval do
  # Response statuses
  RESPONSE_STATUSES = {
    success: 'success',
    error: 'error'
  }.freeze

  # Access control
  DENIES_ACCESS = 'denies access'.freeze
  DENIES_ADMIN = 'denies admin'.freeze
  DENIES_COMPANY_ADMIN = 'denies company_admin'.freeze
  DENIES_ACTIVATE = 'denies activate'.freeze
  DENIES_DEACTIVATE = 'denies deactivate'.freeze
  DENIES_UPDATE = 'denies update'.freeze
  DENIES_CREATE = 'denies create'.freeze
  DENIES_DESTROY = 'denies destroy'.freeze
  ALLOWS_SUPER_ADMIN = 'allows super admin'.freeze
  ALLOWS_ADMIN = 'allows admin'.freeze
  ALLOWS_EMPLOYEE = 'allows employee'.freeze
  ALLOWS_ACCESS = 'allows access'.freeze
  ALLOWS_SHOW = 'allows show'.freeze
  ALLOWS_INDEX = 'allows index'.freeze
  ALLOWS_CREATE = 'allows create'.freeze
  ALLOWS_UPDATE = 'allows update'.freeze
  ALLOWS_DESTROY = 'allows destroy'.freeze
  ALLOWS_ALL_ACTIONS = 'allows all actions'.freeze
  DENIES_SHOW = 'denies show'.freeze
  WHEN_UNAUTHORIZED = 'when unauthorized'.freeze
  WHEN_AUTHORIZED = 'when authorized'.freeze
  WHEN_USER_IS_ADMIN = 'when user is admin'.freeze
  WHEN_USER_IS_SUPER_ADMIN = 'when user is super admin'.freeze
  WHEN_USER_IS_EMPLOYEE = 'when user is employee'.freeze
  WHEN_USER_NOT_COMPANY_MEMBER = 'when user is not company member'.freeze
  WHEN_USER_IS_NIL = 'when user is nil'.freeze
  WHEN_USER_AND_RECORD_EXIST = 'when user and record exist'.freeze
  SUPER_ADMIN_CONTEXT = 'when user is super admin'.freeze
  NON_SUPER_ADMIN_CONTEXT = 'when user is not super admin'.freeze
  NOT_SUPER_ADMIN_CONTEXT = 'when user is not super admin'.freeze
  NIL_USER_CONTEXT = 'when user is nil'.freeze
  ADMIN_CONTEXT = 'when user is admin'.freeze
  EMPLOYEE_CONTEXT = 'when user is employee'.freeze
  NON_COMPANY_MEMBER_CONTEXT = 'when user is not a company member'.freeze
  DENIES_ACCESS_CONTEXT = 'denies access'.freeze
  GRANT_ACCESS_CONTEXT = 'grants access'.freeze
  GRANTS_ACCESS = 'grants access'.freeze
  GRANTS_ACCESS_WITH_ADMIN_ROLE = 'grants access with admin role'.freeze
  DENIES_ACCESS_WITHOUT_ADMIN_ROLE = 'denies access without admin role'.freeze
  DOWNLOAD_COMPANY_METHOD = '#download_company?'.freeze
  SET_BOILERPLATE_METHOD = '#set_boilerplate?'.freeze
  DOWNLOAD_BOILERPLATE_METHOD = '#download_boilerplate?'.freeze
  DENIES_EMPLOYEE = 'denies employee'.freeze
  DENIES_NIL_USER = 'denies nil user'.freeze
  DOCUMENT_NAME = 'Union Authorization'.freeze
  DENIES_REGULAR_USER = 'denies regular user'.freeze
  ALLOWS_ADMIN_USERS = 'allows admin users'.freeze
  DENIES_REGULAR_USERS = 'denies regular users'.freeze
  UNAUTHORIZED_PARAM = 'unauthorized_param'.freeze
  FORBIDDEN_RESPONSE_DESCRIPTION = 'returns forbidden when not authorized'.freeze
  RAISES_NOT_AUTHORIZED_ERROR = 'raises NotAuthorizedError'.freeze
  AUTHORIZES_PAYEE_UPDATE = 'authorizes payee update'.freeze
  PERMITS_ACCESS_FOR_ACTIVE_ADMIN = 'permits access for active admin'.freeze
  DENIES_ACCESS_FOR_NON_ADMIN = 'denies access for non-admin'.freeze
  DENIES_ACCESS_FOR_NON_MEMBER = 'denies access for non-member'.freeze
  DENIES_ACCESS_FOR_INACTIVE_USER = 'denies access for inactive user'.freeze
  PERMITS_ACCESS_FOR_ANY_PRESENT_USER = 'permits access for any present user'.freeze
  DENIES_ACCESS_FOR_NIL_USER = 'denies access for nil user'.freeze
  AS_A_NON_MEMBER = 'as a non-member'.freeze
  WHEN_USER_PRESENT = 'when user is present'.freeze
  AS_AN_ACTIVE_ADMIN = 'as an active admin'.freeze
  AS_AN_INACTIVE_ADMIN = 'as an inactive admin'.freeze
  AS_AN_INACTIVE_USER = 'as an inactive user'.freeze

  # Test scenarios
  RAISES_RECORD_NOT_FOUND = 'raises record not found'.freeze
  RAISES_ERROR = 'raises error'.freeze
  BOILERPLATE_NOT_FOUND = 'Boilerplate not found'.freeze
  REQUESTS_AUTHENTICATION_MESSAGE = 'requests authentication message'.freeze
  RAISES_ERROR_WHEN_BUSINESS_PROFILE_NOT_FOUND = 'raises error when business profile not found'.freeze
  WITH_VALID_PARAMS = 'with valid params'.freeze
  WITH_INVALID_PARAMS = 'with invalid params'.freeze
  RETURNS_SUCCESS = 'returns success'.freeze
  RETURNS_ERROR = 'returns error'.freeze
  RETURNS_TRUE = 'returns true'.freeze
  RETURNS_FALSE = 'returns false'.freeze
  RETURNS_NOT_FOUND = 'returns not found'.freeze
  RETURNS_PENDING = 'returns pending'.freeze
  RETURNS_ERROR_WHEN_UPDATE_FAILS = 'returns error when update fails'.freeze
  RETURNS_NOT_FOUND_ERROR = 'returns not found error'.freeze
  CREATES_MULTIPLE_INCREMENTS_SUCCESSFULLY = 'creates multiple increments successfully'.freeze
  HANDLES_MIXED_CREATE_AND_UPDATE_OPERATIONS = 'handles mixed create and update operations'.freeze
  WITH_MIXED_OPERATIONS = 'with mixed operations'.freeze
  CREATES_MULTIPLE_ALLOWANCES_SUCCESSFULLY = 'creates multiple allowances successfully'.freeze
  WITH_UPDATE_OPERATIONS = 'with update operations'.freeze
  UPDATES_ALLOWANCES_SUCCESSFULLY = 'updates allowances successfully'.freeze
  WITH_DELETE_OPERATIONS = 'with delete operations'.freeze
  DELETES_ALLOWANCES_SUCCESSFULLY = 'deletes allowances successfully'.freeze
  CREATES_MULTIPLE_REIMBURSEMENTS_SUCCESSFULLY = 'creates multiple reimbursements successfully'.freeze
  WITH_THIRD_PARTY_REIMBURSEMENTS = 'with third party reimbursements'.freeze
  CREATES_REIMBURSEMENTS_FOR_THIRD_PARTIES = 'creates reimbursements for third parties'.freeze
  WITH_COMPLETE_CRUD_OPERATIONS = 'with complete CRUD operations'.freeze
  HANDLES_CREATE_UPDATE_DELETE_IN_SINGLE_REQUEST = 'handles create, update, and delete operations in single request'.freeze
  POST_BULK = 'POST #bulk'.freeze
  BULK_PARAMS = 'bulk_params'.freeze
  WHEN_PAYEE_HAS_NO_ENGAGEMENT = 'when payee has no engagement'.freeze
  WHEN_ADJUSTMENT_NOT_FOUND = 'when adjustment not found'.freeze
  WHEN_PAY_RATE_NOT_FOUND = 'when pay rate not found'.freeze
  TAX_PROFILE_EXISTS = 'tax profile exists'.freeze
  TAX_PROFILE_NOT_EXISTS = 'tax profile does not exist'.freeze
  ERROR_RESPONSE_DESCRIPTION = 'returns error response'.freeze
  ADDS_ERROR = 'adds error'.freeze
  MUST_BE_PRESENT_AND_COMPLETE = 'must be present and complete'.freeze
  COMPLETES_SUCCESSFULLY = 'completes successfully'.freeze
  UPLOAD_METHOD = 'upload method'.freeze
  RESET_METHOD = 'reset method'.freeze
  RETURNS_ERROR_DESCRIPTION = 'returns error description'.freeze
  VALID_DATA_SCENARIO = 'valid data scenario'.freeze
  ANONYMOUS_INDEX_ROUTE = 'anonymous#index'.freeze
  CREATE_DEFAULT_IF_NONE_CONTEXT = 'creates default if none exists'.freeze
  WITH_PAYMENT_CONFIG = 'with payment config'.freeze
  WITH_NO_PREVIOUS_PAYROLL_RUNS = 'with no previous payroll runs'.freeze
  FAILED_TO_CREATE_REPRESENTATIVES = 'Failed to create representatives'.freeze
  WITH_PREVIOUS_PAYROLL_RUN = 'with previous payroll run'.freeze
  WITH_PAYROLL_EMPLOYEE = 'with PayrollEmployee'.freeze
  WITH_PAYROLL_THIRD_PARTY = 'with PayrollThirdParty'.freeze
  NOT_FOUND_CONTEXT = 'when not found'.freeze
  NOT_FOUND_ERROR = 'returns not found error'.freeze
  ONE_TIME_BILLS = 'one-time bills'.freeze
  NOT_FOUND_404 = 'returns 404 when employee not found'.freeze
  EMPLOYEE_NOT_FOUND = 'Employee not found'.freeze
  FEE_PERFORMANCE_PERCENTAGE = 'defaults to fee_performance_percentage'.freeze
  TRANSITION_ERROR = 'returns error for invalid transition'.freeze
  INTERNAL_PAYEE_ENG_NOT_FOUND = 'Internal payee engagement not found'.freeze
  # Common values
  SUPER_ADMIN = 'super_admin'.freeze
  STATUS = 'status'.freeze
  ERROR = 'error'.freeze
  MESSAGE = 'message'.freeze
  IN_PROGRESS_STATUS = 'in-progress'.freeze
  CREATION_FAILED = 'Creation failed'.freeze
  UPDATE_FAILED = 'Update failed'.freeze
  TAX_PROFILE_NOT_FOUND_MESSAGE = 'Tax profile not found'.freeze
  JOHN_DOE = 'John Doe'.freeze
  ERRORS = 'errors'.freeze

  # URLs and paths
  CABLE_URL = '/cable'.freeze
  SELECT_COMPANY_PATH = '/select_company'.freeze
  LOGIN_PATH = '/login'.freeze
  REGISTER_PATH = '/register'.freeze
  TEST_SIGNATURE_PATH = 'spec/fixtures/files/test_signature.png'.freeze
  IMAGE_PNG_TYPE = 'image/png'.freeze

  # Test data values
  TEST_EMAIL = 'test@example.com'.freeze
  TEST_BANK = 'Test Bank'.freeze
  TEST_ADDRESS = '123 Test St'.freeze
  TEST_COMPANY = 'Test Company'.freeze
  APPLICATION_PDF_TYPE = 'application/pdf'.freeze
  TEST_PDF = 'test.pdf'.freeze
  PDF_CONTENT_TYPE = 'application/pdf'.freeze
  CC_EMAIL = 'cc@example.com'.freeze
  VENDOR_CORP = 'Vendor Corp'.freeze
  TEST_VENDOR_LLC = 'Test Vendor LLC'.freeze
  ABC_CORP = 'ABC Corp'.freeze
  UPDATED_COMPANY = 'Updated Company'.freeze
  TEST_STREET_ADDRESS = '123 Test St'.freeze
  W4_FORM_TITLE = 'W-4 Form'.freeze
  RETURNS_N_A = 'returns N/A'.freeze

  # Error messages
  NAME_BLANK_ERROR = "Name can't be blank".freeze
  PAYEE_NOT_FOUND = 'Payee not found'.freeze
  COMPANY_SUBMITTED_ERROR = 'Company already submitted'.freeze
  COMPANY_APPROVED_ERROR = 'Company already approved'.freeze
  BANK_CONFIG_SUCCESS_MESSAGE = 'Bank configuration saved successfully'.freeze
  ERROR_MESSAGE = 'Error occurred'.freeze
  RESPONSE_BODY_EMPTY_OR_AUTH_FAILED = 'Response body empty or authentication failed'.freeze

  # Union and config values
  SAG_AFTRA_UNION_TYPE = 'sag_aftra'.freeze
  PERIOD_2025_01 = '2025-01'.freeze
  CHANGES_NEEDED = 'Changes needed'.freeze

  # Union deduction categories
  AEA_DUES = 'AEA-Dues'.freeze
  AEA_401K = 'AEA-401k'.freeze
  AEA_HEALTH = 'AEA-Health'.freeze
  AEA_PENSION = 'AEA-Pension'.freeze

  # Test data
  BASE_RATES = {
    low: 25.0,
    medium: 40.0,
    high: 45.0
  }.freeze

  ADJUSTMENT_AMOUNTS = {
    small: 15.0,
    medium: 50.0,
    large: 150.0
  }.freeze

  BENEFIT_PERCENTAGES = {
    low: 4.0,
    medium: 6.0,
    high: 8.0
  }.freeze

  ADJUSTMENT_CATEGORIES = {
    overtime: 'Overtime',
    health_insurance: 'Health Insurance',
    union_dues: 'Union Dues'
  }.freeze

  DEDUCTION_CATEGORIES = {
    pre_tax: 'pre_tax',
    post_tax: 'post_tax',
    benefit: 'benefit'
  }.freeze

  DEDUCTION_TYPES = {
    k401: '401k',
    health_insurance: 'Health Insurance',
    union_dues: 'Union Dues'
  }.freeze

  # Validation error messages
  BLANK_ERROR = "can't be blank".freeze
  TAKEN_ERROR = 'has already been taken'.freeze
  CANT_BE_BLANK = "can't be blank".freeze
  PAYEE_ADJUSTMENT_TYPE_ERROR = 'PayeeAdjustment is only allowed for employees or loanouts'.freeze
  ENGAGEMENT_PAYEE_TYPE_ERROR = 'must be an employee or loanout'.freeze
  EMAIL_INVALID_ERROR = 'Email is invalid'.freeze
  MAIL_ERROR = 'Mail error'.freeze
  TAX_PROFILE_NOT_FOUND_FOR_PAYEE = 'Tax profile not found for this payee'.freeze
  INVALID_DATA_ERROR = 'Invalid data'.freeze
  PERCENTAGE_SUM_VALIDATION_ERROR = 'Percentage sum validation error'.freeze
  JOHN_USER = 'john@example.com'.freeze

  # Test IDs and identifiers
  REQUEST_ID = 'test_request_123'.freeze
  TEST_SUB = 'test_sub_123'.freeze
  TEST_USER_NAME = 'testuser'.freeze
  JOHN_DOE_EMAIL = 'john.doe@example.com'.freeze
  REP_EMAIL = 'rep@example.com'.freeze
  TEST_PDF_FILENAME = 'test_document.pdf'.freeze
  TEST_TXT = 'test.txt'.freeze
  TMP_TEST_PATH = '/tmp/test_file.pdf'.freeze

  # Union and configuration constants
  NON_UNION_TYPE = 'non-union'.freeze
  TEST_UNION = 'Test Union'.freeze
  TEST_CITY = 'Test City'.freeze
  EXPECTED_ADDRESS = '123 Test St, Test City, TS, 12345'.freeze

  # Navigation paths
  DASHBOARD_PATH = '/dashboard'.freeze

  # Additional test constants
  TEST_STATE = 'CA'.freeze
  TEST_ZIP = '90210'.freeze
  TEST_COUNTRY = 'US'.freeze
  TEST_UUID = '550e8400-e29b-41d4-a716-446655440000'.freeze
  CONTENT_TYPE_HEADER = 'Content-Type'.freeze
  CONTENT_DISPOSITION_HEADER = 'Content-Disposition'.freeze
  TEST_DATE = '2025-01-01'.freeze
  SUCCESS_MESSAGE = 'User invited successfully'.freeze
  JANE_SMITH_EMAIL = 'jane.smith@example.com'.freeze
  OCTET_STREAM_TYPE = 'application/octet-stream'.freeze
  CHECK_HQ_API_BASE_URL = 'https://sandbox.checkhq.com/v1'.freeze
  OFF_CYCLE_REASON = 'Missed payroll'.freeze
end
