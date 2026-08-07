module LogSanitization
  extend ActiveSupport::Concern

  private

  def sanitize_for_log(input)
    ERB::Util.html_escape(input.to_s.gsub(/[\r\n]/, ' ').strip)
  end
end
