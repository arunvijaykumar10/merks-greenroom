class CompanyWorkLocation < ApplicationRecord
  belongs_to :company
  belongs_to :work_location
end
