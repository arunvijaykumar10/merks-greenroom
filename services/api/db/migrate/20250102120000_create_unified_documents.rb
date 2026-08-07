class CreateUnifiedDocuments < ActiveRecord::Migration[8.0]
  def change
    create_table :documents do |t|
      t.references :documentable, polymorphic: true, null: false
      t.string :document_category, null: false
      t.string :document_type, null: false
      t.string :title
      t.references :uploaded_by, null: true
      t.integer :version, default: 1, null: false
      t.references :replaces_document, null: true
      t.timestamp :signed_at
      t.timestamp :discarded_at
      t.timestamps
    end

    add_index :documents, %i[documentable_type documentable_id document_category]
    add_index :documents, %i[documentable_type documentable_id document_type],
              name: 'index_documents_on_documentable_and_type'
    add_index :documents, %i[documentable_type documentable_id document_type version],
              name: 'index_documents_version'
    add_index :documents, :discarded_at
  end
end
