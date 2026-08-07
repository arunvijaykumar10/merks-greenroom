FactoryBot.define do
  factory :union do
    name { 'SAG-AFTRA' }
    code { name.parameterize.upcase }

    trait :writers_guild do
      name { 'Writers Guild of America' }
      code { 'WGA' }
    end

    trait :directors_guild do
      name { 'Directors Guild of America' }
      code { 'DGA' }
    end

    trait :aea do
      name { "Actors' Equity Association" }
      code { 'AEA' }
    end

    trait :atpam do
      name { 'Association of Theatrical Press Agents and Managers' }
      code { 'ATPAM' }
    end
  end
end
