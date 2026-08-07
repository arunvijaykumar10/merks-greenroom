require 'rails_helper'

RSpec.describe UploadsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:tenant) { create(:tenant) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    company.update(tenant: tenant)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)
  end

  describe '#presigned_url' do
    let(:valid_params) do
      {
        filename: TEST_PDF_FILENAME,
        byte_size: 1024,
        checksum: 'abc123',
        content_type: PDF_CONTENT_TYPE
      }
    end

    let(:files_params) do
      {
        files: [
          {
            filename: 'test1.pdf',
            byte_size: 1024,
            checksum: 'abc123',
            content_type: PDF_CONTENT_TYPE
          },
          {
            filename: 'test2.jpg',
            byte_size: 2048,
            checksum: 'def456',
            content_type: 'image/jpeg'
          }
        ]
      }
    end

    context 'when authorized and company context is set' do
      it 'authorizes upload, creates blobs and renders presigned_url' do
        blob = double(signed_id: 'signed_id', service_url_for_direct_upload: 'url',
                      service_headers_for_direct_upload: {})
        expect(controller).to receive(:create_blob_for_file).and_return(blob)

        post :presigned_url, params: valid_params
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@blobs)).to include(blob)
      end

      it 'generates presigned URLs for multiple files with index' do
        blob1 = double(signed_id: 'signed_id_1')
        blob2 = double(signed_id: 'signed_id_2')
        expect(controller).to receive(:create_blob_for_file).with(instance_of(ActionController::Parameters),
                                                                  0).and_return(blob1)
        expect(controller).to receive(:create_blob_for_file).with(instance_of(ActionController::Parameters),
                                                                  1).and_return(blob2)

        post :presigned_url, params: files_params
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@blobs)).to eq([blob1, blob2])
      end

      it 'renders json error when company context missing' do
        allow(Current).to receive(:company).and_return(nil)

        post :presigned_url, params: valid_params
        expect(response).to have_http_status(:internal_server_error)
      end

      it 'renders json error when tenant missing' do
        company.update(tenant: nil)

        post :presigned_url, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body).to eq({ 'status' => 'error',
                                             'message' => 'Company context not established for file upload.' })
      end

      it 'handles exceptions and renders internal server error' do
        allow(controller).to receive(:create_blob_for_file).and_raise(StandardError.new('Test error'))
        expect(Rails.logger).to receive(:error).with('Error generating presigned URL for upload: Test error')

        post :presigned_url, params: valid_params
        expect(response).to have_http_status(:internal_server_error)
        expect(response.parsed_body).to eq({ 'status' => 'error',
                                             'message' => 'Failed to generate presigned URL: Test error' })
      end

      it 'returns early when company context not established' do
        allow(Current).to receive(:company).and_return(nil)
        expect(controller).not_to receive(:create_blob_for_file)

        post :presigned_url, params: valid_params
      end
    end

    context 'when unauthorized' do
      before { allow(Current).to receive(:user_profile).and_return(create(:user_profile)) }

      it 'denies access' do
        post :presigned_url, params: valid_params
        expect(response).to have_http_status(:forbidden)
        expect(response.parsed_body).to eq({ 'status' => 'error',
                                             'message' => 'You are not authorized to perform this action' })
      end
    end
  end

  describe 'private methods' do
    describe '#create_blob_for_file' do
      let(:file_params) do
        {
          filename: TEST_PDF_FILENAME,
          byte_size: 1024,
          checksum: 'abc123',
          content_type: PDF_CONTENT_TYPE
        }
      end

      it 'creates blob with custom S3 key' do
        allow(SecureRandom).to receive(:uuid).and_return(TEST_UUID)
        expect(ActiveStorage::Blob).to receive(:create_before_direct_upload!).with(
          filename: TEST_PDF_FILENAME,
          byte_size: 1024,
          checksum: 'abc123',
          content_type: PDF_CONTENT_TYPE,
          key: "#{tenant.id}/#{company.id}/#{TEST_UUID}/0_#{TEST_PDF_FILENAME}"
        )

        controller.send(:create_blob_for_file, file_params, 0)
      end

      it 'handles missing file attributes with defaults' do
        minimal_file = { filename: TEST_PDF_FILENAME }
        allow(SecureRandom).to receive(:uuid).and_return(TEST_UUID)

        expect(ActiveStorage::Blob).to receive(:create_before_direct_upload!).with(
          filename: TEST_PDF_FILENAME,
          byte_size: 0,
          checksum: 'anonymus',
          content_type: OCTET_STREAM_TYPE,
          key: "#{tenant.id}/#{company.id}/#{TEST_UUID}/0_#{TEST_PDF_FILENAME}"
        )

        controller.send(:create_blob_for_file, minimal_file, 0)
      end

      it 'sanitizes filename' do
        file_with_path = { filename: "/path/to/../#{TEST_PDF_FILENAME}" }
        allow(SecureRandom).to receive(:uuid).and_return(TEST_UUID)

        expect(ActiveStorage::Blob).to receive(:create_before_direct_upload!).with(
          filename: TEST_PDF_FILENAME,
          byte_size: 0,
          checksum: 'anonymus',
          content_type: OCTET_STREAM_TYPE,
          key: "#{tenant.id}/#{company.id}/#{TEST_UUID}/0_#{TEST_PDF_FILENAME}"
        )

        controller.send(:create_blob_for_file, file_with_path, 0)
      end

      it 'handles filename conversion to string' do
        file_with_symbol_filename = { filename: :test_file }
        allow(SecureRandom).to receive(:uuid).and_return(TEST_UUID)

        expect(ActiveStorage::Blob).to receive(:create_before_direct_upload!).with(
          filename: 'test_file',
          byte_size: 0,
          checksum: 'anonymus',
          content_type: OCTET_STREAM_TYPE,
          key: "#{tenant.id}/#{company.id}/#{TEST_UUID}/0_test_file"
        )

        controller.send(:create_blob_for_file, file_with_symbol_filename, 0)
      end
    end

    describe '#blob_response' do
      let(:blob) do
        double(signed_id: 'signed_id', service_url_for_direct_upload: 'upload_url',
               service_headers_for_direct_upload: { CONTENT_TYPE_HEADER => PDF_CONTENT_TYPE })
      end

      it 'returns formatted blob response' do
        result = controller.send(:blob_response, blob)

        expect(result).to eq({
                               signed_id: 'signed_id',
                               direct_upload: {
                                 url: 'upload_url',
                                 headers: { CONTENT_TYPE_HEADER => PDF_CONTENT_TYPE }
                               }
                             })
      end
    end

    describe '#upload_params' do
      it 'permits required upload parameters' do
        controller.params = ActionController::Parameters.new({
                                                               upload: {
                                                                 filename: 'test.pdf',
                                                                 byte_size: 1024,
                                                                 checksum: 'abc123',
                                                                 content_type: 'application/pdf'
                                                               }
                                                             })

        result = controller.send(:upload_params)
        expect(result.keys).to match_array(%w[filename byte_size checksum content_type])
      end
    end
  end

  describe 'missing coverage scenarios' do
    it 'handles upload parameter filtering' do
      upload_params = {
        upload: {
          filename: TEST_PDF_FILENAME,
          byte_size: 1024,
          checksum: 'abc123',
          content_type: PDF_CONTENT_TYPE,
          unauthorized_param: 'should_be_filtered'
        }
      }
      allow(ActiveStorage::Blob).to receive(:create_before_direct_upload!).and_return(double(signed_id: 'signed_id',
                                                                                             service_url_for_direct_upload: 'url', service_headers_for_direct_upload: {}))

      post :presigned_url, params: upload_params
      expect(response).to have_http_status(:ok)
    end

    it 'handles files with missing filename' do
      params_without_filename = { byte_size: 1024 }
      allow(ActiveStorage::Blob).to receive(:create_before_direct_upload!).and_return(double(signed_id: 'signed_id',
                                                                                             service_url_for_direct_upload: 'url', service_headers_for_direct_upload: {}))

      post :presigned_url, params: params_without_filename
      expect(response).to have_http_status(:ok)
    end

    it 'handles empty files array' do
      allow(ActiveStorage::Blob).to receive(:create_before_direct_upload!).and_return(double(signed_id: 'signed_id',
                                                                                             service_url_for_direct_upload: 'url', service_headers_for_direct_upload: {}))

      post :presigned_url, params: { files: [] }
      expect(response).to have_http_status(:ok)
    end

    it 'handles nil filename in file params' do
      file_with_nil_filename = { filename: nil, byte_size: 1024 }
      allow(SecureRandom).to receive(:uuid).and_return(TEST_UUID)

      expect(ActiveStorage::Blob).to receive(:create_before_direct_upload!).with(
        filename: '',
        byte_size: 1024,
        checksum: 'anonymus',
        content_type: OCTET_STREAM_TYPE,
        key: "#{tenant.id}/#{company.id}/#{TEST_UUID}/0_"
      )

      controller.send(:create_blob_for_file, file_with_nil_filename, 0)
    end

    it 'covers blob_response method in presigned_url action' do
      blob = double(
        signed_id: 'test_signed_id',
        service_url_for_direct_upload: 'test_upload_url',
        service_headers_for_direct_upload: { CONTENT_TYPE_HEADER => PDF_CONTENT_TYPE }
      )
      allow(ActiveStorage::Blob).to receive(:create_before_direct_upload!).and_return(blob)

      post :presigned_url, params: { filename: TEST_PDF_FILENAME }

      expect(response).to have_http_status(:ok)
      expect(controller.instance_variable_get(:@blobs)).to include(blob)
    end

    it 'handles authenticate_user before_action' do
      allow(Current).to receive(:user_profile).and_return(nil)
      expect(controller).to receive(:authenticate_user).at_least(:once)

      post :presigned_url, params: { filename: TEST_PDF_FILENAME }
    end

    it 'handles set_company_context before_action' do
      expect(controller).to receive(:set_company_context)

      post :presigned_url, params: { filename: TEST_PDF_FILENAME }
    end
  end
end
