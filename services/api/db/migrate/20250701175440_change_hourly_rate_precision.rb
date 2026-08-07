class ChangeHourlyRatePrecision < ActiveRecord::Migration[8.0]
  def change
    change_column :payee_pay_rates, :hourly_rate, :decimal, precision: 15, scale: 10
  end
end
