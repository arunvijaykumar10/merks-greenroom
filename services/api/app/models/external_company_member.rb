class ExternalCompanyMember < ApplicationRecord
  include Discard::Model

  belongs_to :company
  belongs_to :business_profile
  belongs_to :user_profile, optional: true
  belongs_to :access_role, class_name: 'AccessRole', optional: true
  has_many :payees, as: :payable, dependent: :destroy

  def mandatory_fields?
    business_profile&.mandatory_fields?
  end

  def self.company_profile_ids
    Current.company.external_company_members.pluck(:business_profile_id)
  end
end
