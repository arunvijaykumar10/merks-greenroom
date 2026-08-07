class CreatePayrollEmployeeThirdPartyAssociations < ActiveRecord::Migration[8.0]
  def change
    create_table :payroll_employee_third_party_associations do |t|
      t.references :payroll_employee, null: false, foreign_key: true
      t.references :payroll_third_party, null: false, foreign_key: true
      t.string :association_type, null: false # 'agent_commission', 'manager_commission', 'child_trust'
      t.decimal :percentage, precision: 12, scale: 5 # For commission calculations
      t.timestamps
    end

    add_index :payroll_employee_third_party_associations,
              %i[payroll_employee_id payroll_third_party_id association_type],
              unique: true,
              name: 'index_pe_tp_associations_on_employee_and_third_party'
  end
end
