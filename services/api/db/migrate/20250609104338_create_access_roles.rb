class CreateAccessRoles < ActiveRecord::Migration[8.0]
  def change
    create_table :access_roles do |t|
      t.string :name, null: false
      t.string :category # performance, crew, musician
      t.string :role_type # lead, ensemble
      t.string :level
      t.string :agreement_type
      t.references :union_association, foreign_key: { to_table: :unions }
      t.timestamps
    end

    add_index :access_roles, %i[union_association_id name agreement_type], unique: true
  end
end
