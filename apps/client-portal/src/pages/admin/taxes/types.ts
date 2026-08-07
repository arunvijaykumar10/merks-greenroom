export interface TaxFiling {
  id: number;
  year: number;
  quarter: number;
  status: string;
  payees_count: number;
  filed_on: string | null;
  submission_date: string;
  tax_form: {
    id: number;
    name: string;
    frequency: string;
    jurisdiction: {
      id: number;
      name: string;
      jurisdiction_type: string;
    };
  };
}

export interface TaxFilingsResponse {
  status: string;
  message: string;
  data: TaxFiling[];
}
