class CreatePaymentConfigs < ActiveRecord::Migration[8.0]
  def change
    create_table :payment_configs do |t|
      t.references :paymentable, polymorphic: true, null: false

      t.string  :payment_method
      t.string  :bank_name
      t.string  :routing_number
      t.string  :account_type
      t.string  :bank_account_number
      t.string  :account_holder_name
      t.string  :ext_api_id

      t.timestamp :discarded_at

      t.timestamps
    end
    add_index :payment_configs, %i[paymentable_type paymentable_id]
    add_index :payment_configs, :ext_api_id
  end
end
