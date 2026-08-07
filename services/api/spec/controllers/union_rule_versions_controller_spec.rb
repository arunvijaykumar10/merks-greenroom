require 'rails_helper'

RSpec.describe UnionRuleVersionsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:union) { create(:union) }
  let(:access_role) { create(:access_role) }
  let(:union_rule_version) { create(:union_rule_version, union_association: union, access_role: access_role) }

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    allow(controller).to receive(:authenticate_user)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
  end

  describe '#index' do
    it 'returns all union rule versions' do
      allow(controller).to receive(:policy_scope).with(UnionRuleVersion).and_return(UnionRuleVersion.all)
      allow(controller).to receive(:render)

      controller.index

      expect(controller.instance_variable_get(:@union_rule_versions)).to eq(UnionRuleVersion.all)
    end

    it 'filters by union_id when provided' do
      scope = double('Scope')
      allow(controller).to receive(:policy_scope).with(UnionRuleVersion).and_return(scope)
      allow(scope).to receive(:where).with(union_id: union.id.to_s).and_return([union_rule_version])
      allow(controller).to receive(:params).and_return({ union_id: union.id.to_s })
      allow(controller).to receive(:render)

      controller.index

      expect(controller.instance_variable_get(:@union_rule_versions)).to eq([union_rule_version])
    end

    it 'filters by access_role_id when provided' do
      scope = double('Scope')
      allow(controller).to receive(:policy_scope).with(UnionRuleVersion).and_return(scope)
      allow(scope).to receive(:where).with(access_role_id: access_role.id.to_s).and_return([union_rule_version])
      allow(controller).to receive(:params).and_return({ access_role_id: access_role.id.to_s })
      allow(controller).to receive(:render)

      controller.index

      expect(controller.instance_variable_get(:@union_rule_versions)).to eq([union_rule_version])
    end
  end

  describe '#show' do
    it 'authorizes and returns union rule version' do
      expect(controller).to receive(:authorize).with(union_rule_version)
      allow(controller).to receive(:render)
      controller.instance_variable_set(:@union_rule_version, union_rule_version)

      controller.show

      expect(controller.instance_variable_get(:@union_rule_version)).to eq(union_rule_version)
    end
  end

  describe '#create' do
    let(:valid_params) do
      {
        union_rule_version: {
          union_id: union.id,
          access_role_id: access_role.id,
          rule_type: 'overtime',
          value: 1.5,
          unit: 'multiplier',
          effective_from: Date.current,
          active: true
        }
      }
    end

    it 'creates union rule version successfully' do
      new_union_rule_version = double('UnionRuleVersion')
      allow(UnionRuleVersion).to receive(:new).and_return(new_union_rule_version)
      allow(new_union_rule_version).to receive(:save).and_return(true)
      expect(controller).to receive(:authorize).with(new_union_rule_version)
      allow(controller).to receive(:union_rule_version_params).and_return(valid_params[:union_rule_version])
      allow(controller).to receive(:render)

      controller.create

      expect(controller.instance_variable_get(:@union_rule_version)).to eq(new_union_rule_version)
    end

    it 'returns errors when creation fails' do
      new_union_rule_version = double('UnionRuleVersion')
      allow(UnionRuleVersion).to receive(:new).and_return(new_union_rule_version)
      allow(new_union_rule_version).to receive(:save).and_return(false)
      allow(new_union_rule_version).to receive_message_chain(:errors, :full_messages).and_return(['Error'])
      expect(controller).to receive(:authorize).with(new_union_rule_version)
      allow(controller).to receive(:union_rule_version_params).and_return(valid_params[:union_rule_version])
      allow(controller).to receive(:render)

      controller.create

      expect(controller.instance_variable_get(:@union_rule_version)).to eq(new_union_rule_version)
    end
  end

  describe '#update' do
    let(:update_params) do
      {
        id: union_rule_version.id,
        union_rule_version: {
          value: 2.0,
          active: false
        }
      }
    end

    it 'updates union rule version successfully' do
      expect(controller).to receive(:authorize).with(union_rule_version)
      allow(union_rule_version).to receive(:update).and_return(true)
      allow(controller).to receive(:union_rule_version_params).and_return(update_params[:union_rule_version])
      allow(controller).to receive(:render)
      controller.instance_variable_set(:@union_rule_version, union_rule_version)

      controller.update

      expect(controller.instance_variable_get(:@union_rule_version)).to eq(union_rule_version)
    end

    it 'returns errors when update fails' do
      expect(controller).to receive(:authorize).with(union_rule_version)
      allow(union_rule_version).to receive(:update).and_return(false)
      allow(union_rule_version).to receive_message_chain(:errors, :full_messages).and_return(['Update failed'])
      allow(controller).to receive(:union_rule_version_params).and_return(update_params[:union_rule_version])
      allow(controller).to receive(:render)
      controller.instance_variable_set(:@union_rule_version, union_rule_version)

      controller.update

      expect(controller.instance_variable_get(:@union_rule_version)).to eq(union_rule_version)
    end
  end

  describe '#destroy' do
    it 'destroys union rule version' do
      expect(controller).to receive(:authorize).with(union_rule_version)
      expect(union_rule_version).to receive(:destroy)
      allow(controller).to receive(:head)
      controller.instance_variable_set(:@union_rule_version, union_rule_version)

      controller.destroy

      expect(controller.instance_variable_get(:@union_rule_version)).to eq(union_rule_version)
    end
  end

  describe 'private methods' do
    describe '#set_union_rule_version' do
      it 'sets union rule version from params' do
        allow(UnionRuleVersion).to receive(:find).with(union_rule_version.id.to_s).and_return(union_rule_version)
        allow(controller).to receive(:params).and_return({ id: union_rule_version.id.to_s })

        controller.send(:set_union_rule_version)

        expect(controller.instance_variable_get(:@union_rule_version)).to eq(union_rule_version)
      end
    end

    describe '#union_rule_version_params' do
      let(:params_hash) do
        {
          union_rule_version: {
            union_id: union.id,
            access_role_id: access_role.id,
            rule_type: 'overtime',
            value: 1.5,
            unit: 'multiplier',
            effective_from: Date.current,
            effective_until: Date.current + 1.year,
            active: true,
            unauthorized_param: 'should_be_filtered'
          }
        }
      end

      it 'permits only allowed parameters' do
        allow(controller).to receive(:params).and_return(ActionController::Parameters.new(params_hash))

        result = controller.send(:union_rule_version_params)

        expected_params = {
          'union_id' => union.id,
          'access_role_id' => access_role.id,
          'rule_type' => 'overtime',
          'value' => 1.5,
          'unit' => 'multiplier',
          'effective_from' => Date.current,
          'effective_until' => Date.current + 1.year,
          'active' => true
        }
        expect(result.to_h).to eq(expected_params)
      end
    end
  end
end
