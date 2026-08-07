module PercentageValidation
  extend ActiveSupport::Concern

  private

  def validate_and_handle_percentage_sum(cleanup_record = nil)
    validation_error = validate_percentage_sum
    if validation_error
      cleanup_record&.destroy
      render json: {
        status: 'error',
        message: validation_error
      }, status: :unprocessable_content
      return false
    end
    true
  end

  def validate_percentage_sum
    engagement = get_engagement_for_validation
    return nil unless engagement

    representatives = engagement.representatives.kept
    authorized_reps = representatives.select(&:check_authorization_received)
    return 'Only one representative can have authorization received' if authorized_reps.many?

    if authorized_reps.any?
      authorized_rep = authorized_reps.first
      other_reps = representatives.reject { |rep| rep == authorized_rep }

      other_rehearsal = other_reps.sum { |rep| (rep.fee_rehearsal_percentage || 0).to_f }
      other_performance = other_reps.sum { |rep| (rep.fee_performance_percentage || 0).to_f }
      return "Representatives rehearsal percentages exceed 100 (current: #{other_rehearsal})" if  other_rehearsal > 100
      return "Representatives performance percentages exceed 100 (current: #{other_performance})" if other_performance > 100

      authorized_rep.update!(
        fee_rehearsal_percentage: 100 - other_rehearsal,
        fee_performance_percentage: 100 - other_performance
      )

      return nil
    end

    representatives_rehearsal_percentage = representatives.sum { |rep| (rep.fee_rehearsal_percentage || 0).to_f }
    representatives_performance_percentage = representatives.sum { |rep| (rep.fee_performance_percentage || 0).to_f }

    %w[rehearsal performance].find do |type|
      total = (type == 'rehearsal' ? representatives_rehearsal_percentage : representatives_performance_percentage)
      return "Representatives #{type} percentages must not be greater than 100 (current: #{total})" if total > 100
    end

    nil
  end

  def get_engagement_for_validation
    @engagement || @internal_payee_engagement || @payee_child_trust_config&.internal_payee_engagement
  end
end
