# frozen_string_literal: true

module Paginatable
  extend ActiveSupport::Concern

  DEFAULT_PER_PAGE = 25
  MAX_PER_PAGE = 100

  def paginate(collection)
    page = params[:page] || 1
    per_page = [params[:per_page].to_i, MAX_PER_PAGE].min
    per_page = DEFAULT_PER_PAGE if per_page <= 0

    collection.page(page).per(per_page)
  end

  def pagination_meta(collection)
    {
      current_page: collection.current_page,
      total_pages: collection.total_pages,
      total_count: collection.total_count,
      per_page: collection.limit_value
    }
  end

  def render_paginated(collection, serializer: nil, **options)
    paginated = paginate(collection)

    render json: {
      data: serializer ? serializer.new(paginated) : paginated,
      meta: pagination_meta(paginated)
    }.merge(options)
  end
end
