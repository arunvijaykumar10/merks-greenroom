class BusinessProfilesController < ApplicationController
  include SecureParams

  def index
    authorize BusinessProfile
    @business_profiles = policy_scope(BusinessProfile)
    render :index
  end

  def show
    id = validate_and_convert_id(:id)
    return unless id

    @business_profile = policy_scope(BusinessProfile).find(id)
    authorize @business_profile
    render :show
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def create
    @business_profile = BusinessProfile.new
    authorize @business_profile
    @business_profile.assign_attributes(business_profile_params)

    if @business_profile.save
      render :show, status: :created
    else
      render json: { error: 'Failed to create business profile' }, status: :unprocessable_content
    end
  end

  def update
    id = validate_and_convert_id(:id)
    return unless id

    @business_profile = BusinessProfile.find(id)
    authorize @business_profile

    if @business_profile.update(business_profile_params)
      render :show
    else
      render json: { error: 'Failed to update business profile' }, status: :unprocessable_content
    end
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def destroy
    id = validate_and_convert_id(:id)
    return unless id

    @business_profile = BusinessProfile.find(id)
    authorize @business_profile
    @business_profile.destroy

    head :no_content
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  private

  def business_profile_params
    params.expect(
      business_profile: [:email, :company_name, :fein,
                         { addresses_attributes: %i[
                             id address_line1 address_line2 city state postal_code country _destroy
                           ],
                           primary_contact_attributes: %i[id first_name last_name email] }]
    )
  end
end
