class CreatePayrollThirdParties < ActiveRecord::Migration[8.0]
  def change
    create_table :payroll_third_parties do |t|
      t.references :payroll_run, null: false, foreign_key: true
      t.references :payee, null: false, foreign_key: true
      t.references :payroll_line_item, null: true, foreign_key: true
      t.string :third_party_type, null: false # vendor, contractor, agent, manager
      t.decimal :amount, precision: 10, scale: 2
      t.decimal :percentage, precision: 5, scale: 2
      t.string :purpose # services, bill_payment, commission
      t.text :notes
      t.references :source_payee, foreign_key: { to_table: :payees }, null: true # for agents/managers

      t.timestamps
    end

    add_index :payroll_third_parties, %i[payroll_run_id payee_id third_party_type], unique: true
    add_index :payroll_third_parties, :third_party_type
  end
end
