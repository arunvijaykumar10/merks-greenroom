class IrsTaxFilingSeeder
  def self.seed_for_company(company)
    # this is mock data for UI testing purposes. In real scenario, filings would be fetched from external API
    periods = %w[q1 q2 q3 q4]
    periods.each do |period|
      filing_data = {
        'id' => "com_fil_#{SecureRandom.alphanumeric(20)}",
        'company' => company.ext_api_id,
        'year' => 2025,
        'period' => period,
        'label' => 'Federal Quarterly Tax Return',
        'due_at' => '2025-04-30T00:00:00Z',
        'filed_at' => '2025-04-20T15:30:00Z',
        'filing_attempts' => 0,
        'document' => "doc_#{rand(1000..9999)}",
        'amends' => nil,
        'amended_by' => "com_fil_#{SecureRandom.alphanumeric(20)}",
        'status' => 'filed',
        'status_history' => [
          {
            'status' => 'filed',
            'status_at' => '2025-04-20T15:30:00Z',
            'blocked_reasons' => nil
          }
        ]
      }

      TaxFiling.find_or_create_by(
        company: company,
        ext_api_id: filing_data['id']
      ) do |filing|
        filing.filing_type = period
        filing.filing_data = filing_data
      end
    end
  end
end
