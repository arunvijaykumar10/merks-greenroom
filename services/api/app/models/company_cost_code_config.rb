require 'rubyXL'

class CompanyCostCodeConfig < ApplicationRecord
  self.inheritance_column = :_type_disabled

  belongs_to :company, optional: true

  validates :code_type, inclusion: { in: %w[boilerplate custom] }
  validates :data, presence: true
  validates :company_id, uniqueness: { scope: :code_type }, if: -> { company_id.present? }

  scope :boilerplate, -> { where(code_type: 'boilerplate', company_id: nil) }
  scope :custom, -> { where(code_type: 'custom') }

  def self.update_boilerplate
    workbook = RubyXL::Parser.parse(Rails.root.join('lib/assets/GR_COST_CODES.xlsx'))
    boilerplate = find_or_initialize_by(code_type: 'boilerplate', company_id: nil)
    boilerplate.data = parse_workbook(workbook)
    boilerplate.save! if boilerplate.data.present?
    boilerplate.data
  end

  def self.parse_workbook(workbook)
    cost_codes = []

    workbook.worksheets.each do |sheet|
      next if sheet.nil? || sheet[0].nil?

      header_row_index = 0
      headers = sheet[header_row_index]&.cells&.map { |cell| cell&.value.to_s.strip } || []

      normalized_headers = headers.map { |h| h.to_s.strip.downcase }

      code_num_index = normalized_headers.index('code number')
      code_class_index = normalized_headers.index('code class')
      expense_name_index = normalized_headers.index('expense name')
      expense_description_index = normalized_headers.index('expense description')

      next unless code_num_index && code_class_index && expense_name_index

      sheet.each_with_index do |row, index|
        next if index == header_row_index || row.nil?

        code_number = row[code_num_index]&.value.to_s.strip
        code_class = row[code_class_index]&.value.to_s.strip
        expense_name = row[expense_name_index]&.value.to_s.strip
        expense_description = expense_description_index ? row[expense_description_index]&.value.to_s.strip : ''

        next if code_number.blank? || code_class.blank? || expense_name.blank?

        cost_codes << {
          'id' => index,
          'code_number' => code_number,
          'code_class' => code_class,
          'expense_name' => expense_name,
          'expense_description' => expense_description
        }
      end
    end

    cost_codes
  end

  def self.merge_with_boilerplate(custom_codes)
    boilerplate = CompanyCostCodeConfig.boilerplate.first
    return custom_codes unless boilerplate

    custom_code_classes = custom_codes.pluck('code_class').uniq
    boilerplate_code_classes = boilerplate.data.pluck('code_class').uniq
    custom_class_hash = custom_codes
                        .select { |c| custom_code_classes.include?(c['code_number']) }
                        .to_h { |c| [c['code_number'], c['expense_name']] }
    boilerplate_class_hash = boilerplate.data
                                        .select { |c| boilerplate_code_classes.include?(c['code_number']) }
                                        .to_h { |c| [c['code_number'], c['expense_name']] }

    # 1. Duplicates by name
    duplicate_by_name = boilerplate_class_hash.select do |_code_class, name|
      custom_class_hash.value?(name)
    end.keys

    # 2. Conflicts by class number
    duplicate_by_code = boilerplate_class_hash.keys & custom_class_hash.keys

    # Merge both sets
    duplicate_classes = (duplicate_by_name + duplicate_by_code).uniq

    # Reject all boilerplate rows with those classes
    pruned_boilerplate_data = boilerplate.data.reject do |row|
      duplicate_classes.include?(row['code_class'])
    end
    pruned_boilerplate_data + custom_codes
  end

  def reset_to_boilerplate!
    return unless code_type == 'custom' && company_id.present?

    boilerplate = CompanyCostCodeConfig.boilerplate.first
    raise StandardError, 'No boilerplate config found' unless boilerplate

    self.data = boilerplate.data.deep_dup
    save!
  end
end
