class CreateDocumentSettings < ActiveRecord::Migration[7.1]
  def change
    create_table :document_settings do |t|
      t.references :company, null: false, foreign_key: true
      t.string :name, null: false
      t.string :doc_type, null: false
      t.boolean :required, default: true, null: false

      t.timestamps
    end
  end
end
