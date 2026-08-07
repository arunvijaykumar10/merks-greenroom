class AuditLogsController < ApplicationController
  include SecureParams

  before_action :set_audit_log, only: [:show]

  def index
    @audit_logs = policy_scope(AuditLog).order(timestamp: :desc)
    authorize AuditLog
    render :index
  end

  def show
    authorize @audit_log
    render :show
  end

  private

  def set_audit_log
    id = validate_and_convert_id(:id)
    return unless id

    @audit_log = policy_scope(AuditLog).find(id)
  end
end
