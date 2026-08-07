export const payee_onboarding_data = {
  employee: {
    email: "jane.smith10@gmail.com",
    first_name: "Jane",
    last_name: "Smith",
    ssn: "432-18-7511",
    phone: "(518) 555-2837",
    dob: "05/5/2005",
    gender: "Male",
    address: "756 United States HWY, New Lebanon, NY 12125, US",
    work_location: "630 Ninth Ave, Suite 401, New York",
    union: "Actors' Equity Association",
    job_title: "Principal Actor",
    role_name: "Actor",
    k401_contribution: "50%",
    allowance_amount: "$45/Week",
    tax_dollar_amount: "$78",
    filing_status: "Married",
    bank: "Capital One, N.A.",
    account_number: "873492105684",
  },

  agent: {
    email: "michael.johnson1@agent.com",
    agency_name: "Silverline Talent Group",
    ein: "34-8626159",
    rehearsal_fee_percentage: "4%",
    performance_fee_percentage: "8%",
    bank: "Capital One, N.A.",
    account_number: "728394561029485",
    tax_classification: "S Corporation",
  },

  manager: {
    email: "daniel.williams1@manager.com",
    agency_name: "Apex Management",
    ein: "58-6392047",
    rehearsal_fee_percentage: "2%",
    performance_fee_percentage: "7%",
    bank: "JPMorgan Chase (Downstate)",
    account_number: "639284750193847",
    tax_classification: "C Corporation",
  },

  loanout: {
    entity: {
      entity_name: "BrightStar LoanOut Inc",
      email: "emily.brown17@loanout.com",
      ein: "26-9483751",
      address: "756 United States HWY, New Lebanon, NY 12125, US",
    },

    individual: {
      first_name: "Emily",
      last_name: "Brown",
      email: "emily.brown17@loanout.com",
      ssn: "521-44-9086",
      phone: "(617) 555-7392",
      dob: "12/15/2005",
      gender: "Male",
      address: "456 Boston Post Rd, Windham",
      work_location: "630 Ninth Ave, Suite 401, New York",
    },

    contractor_tax: {
      trade_name: "BrightStar DBA",
      exempt_payee_code: "07",
      fatca_exemption_code: "12",
      account_numbers: "25",
      tax_classification: "Individual / Sole Proprietor",
    },
  },

  bank_payment: {
    bank: "Capital One, N.A.",
    account_type: "Savings",
    account_number: "873492105684",
  },

  payment_rates: {
    amount: "2717",
    pay_frequency: "Week",
  },

  increments: {
    first: "Chorus Part Increment",
    first_amount: 25,
    second: "Chorus Understudy Increment",
    second_amount: 17.5,
  },
};
