# frozen_string_literal: true

module EventPublisher
  extend ActiveSupport::Concern

  included do
    class_attribute :observers, default: []
  end

  class_methods do
    def add_observer(observer) = self.observers += [observer]
    def remove_observer(observer) = self.observers -= [observer]
    def notify_observers(event_name, *) = observers.each { it.update(event_name, *) if it.respond_to?(:update) }
  end

  def notify_observers(event_name, *) = self.class.notify_observers(event_name, self, *)
end
