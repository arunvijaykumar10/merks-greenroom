# db/seeds/union_config.rb
require 'csv'

Rails.logger.debug '📑 Seeding unions, access roles, and union rule versions from CSV...'

effective_date = Date.new(2025, 1, 1)

def create_union(union_name, union_code)
  Union.find_or_create_by!(name: union_name) do |u|
    u.code = union_code
  end
end

def create_access_role(union, name, agreement_type)
  AccessRole.find_or_create_by!(union_association_id: union.id, name: name, agreement_type: agreement_type) do |ar|
    ar.category = 'union'
    ar.role_type = 'employee'
  end
end

def parse_union_and_agreement(filename)
  base = File.basename(filename, '.csv')

  case base
  when /^Union\s*Config-(.+)/
    content = Regexp.last_match(1)
    case content
    when /^AEA(.+)/ then ['AEA', Regexp.last_match(1).strip]
    when /^ATPAM(.+)/ then ['ATPAM', Regexp.last_match(1).strip]
    when /^SDC(.+)/ then ['SDC', Regexp.last_match(1).strip]
    else [content[0..2], (content[3..] || 'Standard').strip]
    end
  when /^([A-Z]+)\s+(.+)/
    [Regexp.last_match(1), Regexp.last_match(2)]
  else
    return [nil, nil, nil]
  end => [union_code, agreement_type]

  agreement_type = 'Standard' if agreement_type.empty?

  union_name = case union_code
               when 'AEA' then "Actors' Equity Association"
               when 'SDC' then 'Stage Directors and Choreographers Society'
               when 'ATPAM' then 'Association of Theatrical Press Agents and Managers'
               else union_code
               end

  [union_name, union_code, agreement_type]
end

def extract_level_name(level_col)
  case level_col
  when /Musical/i then 'Musical'
  when /Dramatic/i then 'Dramatic'
  when /Tier\s*-?\s*(\d+|I+)/i then "Tier #{Regexp.last_match(1)}"
  else level_col
  end
end

def create_union_rule_version(union, role, agreement_type, rule_effective_date, rule_data, level_name = nil)
  UnionRuleVersion.find_or_create_by!(
    union_association_id: union.id,
    access_role: role,
    agreement_type: agreement_type,
    effective_from: rule_effective_date,
    level: level_name
  ) do |rule|
    rule.rule_data = rule_data
    rule.active = true
  end
end

def build_rule_data(job_data, sections, agreement_type, _level_col = nil, level_value = nil)
  base_data = job_data.reject { |k, _| k.to_s.match?(/Tier|Musical|Dramatic/i) }
  rule_data = base_data.merge(sections).merge('agreement_type' => agreement_type)

  rule_data['Weekly Minimum'] = level_value.presence || job_data['Weekly Minimum'].presence

  rule_data
end

def process_union_csv(csv_data, union, agreement_type, effective_date)
  header_idx = csv_data.find_index { |row| row[0]&.include?('Job Title') } || 0
  header = csv_data[header_idx]

  job_titles = csv_data[(header_idx + 1)..].take_while do |row|
    row[0].present? && !row[0].match?(/Weekly|Employer|Deductions|Leave|Salary/)
  end.map do |row|
    job_data = { title: row[0].strip }
    header.each_with_index do |col_name, idx|
      next if idx.zero? || col_name.blank?

      job_data[col_name.strip] = row[idx]
    end
    job_data
  end

  sections = {}
  ['Weekly Increments', 'Non-Weekly Compensation', 'Salary Adjustments', 'Employer Fringes', 'Deductions', 'Leave Policies'].each do |section|
    sections[section] = parse_section(csv_data, section)
  end

  job_titles.each do |jt|
    next if jt[:title].empty?

    rule_effective_date = jt['Date'].present? ? Date.parse(jt['Date']) : effective_date
    role = create_access_role(union, jt[:title], agreement_type)
    level_columns = header.select { |h| h&.match?(/Tier|Musical|Dramatic/i) }

    if level_columns.any?
      has_any_level_data = level_columns.any? { |col| jt[col].present? }

      if has_any_level_data
        level_columns.each do |level_col|
          level_value = jt[level_col]
          level_name = extract_level_name(level_col)
          rule_data = build_rule_data(jt, sections, agreement_type, level_col, level_value)

          create_union_rule_version(union, role, agreement_type, rule_effective_date, rule_data, level_name)
          Rails.logger.debug { "✅ Seeded #{jt[:title]} #{level_name} (#{agreement_type}) - Effective: #{rule_effective_date}" }
        end
      else
        level_columns.each do |level_col|
          level_name = extract_level_name(level_col)
          rule_data = build_rule_data(jt, sections, agreement_type)

          create_union_rule_version(union, role, agreement_type, rule_effective_date, rule_data, level_name)
          Rails.logger.debug { "✅ Seeded #{jt[:title]} #{level_name} (#{agreement_type}) - Effective: #{rule_effective_date}" }
        end
      end
    else
      rule_data = build_rule_data(jt, sections, agreement_type)
      create_union_rule_version(union, role, agreement_type, rule_effective_date, rule_data)
      Rails.logger.debug { "✅ Seeded #{jt[:title]} (#{agreement_type}) - Effective: #{rule_effective_date}" }
    end
  end
end

def parse_section(csv_data, section_name)
  start_idx = csv_data.find_index { |row| row[0]&.include?(section_name) }
  return {} unless start_idx

  header_row = csv_data[start_idx + 1]
  return {} unless header_row

  if section_name.include?('Leave')
    data_row = csv_data[start_idx + 2]
    return {} unless data_row

    return header_row.each_with_index.with_object({}) do |(header, idx), hash|
      hash[header.strip] = data_row[idx] if header.present?
    end
  end

  data_start = start_idx + 2
  csv_data[data_start..].take_while { |row| row[0].present? }.each_with_object({}) do |row, hash|
    item_data = header_row.each_with_index.with_object({}) do |(header, idx), item|
      item[header.strip] = row[idx] if header.present?
    end
    hash[row[0].strip] = item_data
  end
end

Rails.root.glob('lib/assets/*.csv').each do |file_path|
  Rails.logger.debug { "Processing file: #{File.basename(file_path)}" }
  union_name, union_code, agreement_type = parse_union_and_agreement(file_path)
  Rails.logger.debug { "Parsed: #{union_name} (#{union_code}) - #{agreement_type}" }
  next unless union_name && union_code && agreement_type

  union = create_union(union_name, union_code)
  csv_data = CSV.read(file_path, encoding: 'utf-8')

  process_union_csv(csv_data, union, agreement_type, effective_date)

  Rails.logger.debug { "🎭 Processed #{union_name} (#{union_code}) - #{agreement_type}" }
end

Rails.logger.debug '🎭 Union config seeding complete.'
