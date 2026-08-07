import _ from 'lodash';
import { act, renderHook } from '@testing-library/react';
import { it, vi, expect, describe, beforeEach } from 'vitest';

import { useS3Upload } from '../useS3Upload';

// Mock the s3uploads utilities
vi.mock('src/utils/s3uploads', () => ({
  uploadToS3: vi.fn(),
  computeChecksum: vi.fn(),
}));

// Mock the API hook
vi.mock('src/pages/common/api', () => ({
  useGetPresignedUrlMutation: vi.fn(),
}));

import { uploadToS3, computeChecksum } from 'src/utils/s3uploads';

import { useGetPresignedUrlMutation } from 'src/pages/common/api';

const mockUploadToS3 = vi.mocked(uploadToS3);
const mockComputeChecksum = vi.mocked(computeChecksum);
const mockUseGetPresignedUrlMutation = vi.mocked(useGetPresignedUrlMutation);

describe('useS3Upload', () => {
  const mockGetPresignedUrl = vi.fn();

  const createMockFile = (name: string, content = 'content') =>
    new File([content], name, { type: 'text/plain' });

  const createMockPresignedData = (count: number) => ({
    data: _.times(count, (i) => {
      const signedIdNumber = 123 + i * 333;
      const keySuffix = count > 1 ? `-${i + 1}` : '';
      return {
        direct_upload: { url: 'https://s3.test.com', headers: {} },
        signed_id: `signed-${signedIdNumber}`,
        key: `test-key${keySuffix}`,
      };
    }),
  });

  const setupMockUpload = (presignedData: any, signedIds: string[]) => {
    mockGetPresignedUrl.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue(presignedData),
    });
    for (const id of signedIds) {
      mockUploadToS3.mockResolvedValueOnce(id);
    }
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetPresignedUrl.mockReturnValue({
      unwrap: vi.fn(),
    });
    mockUseGetPresignedUrlMutation.mockReturnValue([mockGetPresignedUrl, {} as any]);
    mockComputeChecksum.mockResolvedValue('mock-checksum');
  });

  it('initializes with correct default state', () => {
    const { result } = renderHook(() => useS3Upload());

    expect(result.current.progress).toBe(0);
    expect(result.current.status).toBe('idle');
    expect(typeof result.current.uploadFiles).toBe('function');
    expect(typeof result.current.uploadFile).toBe('function');
  });

  it('uploads single file successfully', async () => {
    const mockFile = createMockFile('test.txt');
    const mockPresignedData = createMockPresignedData(1);

    setupMockUpload(mockPresignedData, ['signed-123']);
    mockUploadToS3.mockImplementation((file, presigned, onProgress) => {
      if (onProgress) onProgress(100);
      return Promise.resolve('signed-123');
    });

    const { result } = renderHook(() => useS3Upload());

    let uploadResult: any;
    await act(async () => {
      uploadResult = await result.current.uploadFile(mockFile);
    });

    expect(result.current.status).toBe('success');
    expect(result.current.progress).toBe(100);
    expect(uploadResult).toEqual({ key: 'signed-123' });
    expect(mockComputeChecksum).toHaveBeenCalledWith(mockFile);
    expect(mockGetPresignedUrl).toHaveBeenCalledWith({
      files: [
        {
          filename: 'test.txt',
          byte_size: mockFile.size,
          checksum: 'mock-checksum',
          content_type: 'text/plain',
        },
      ],
    });
    expect(mockUploadToS3).toHaveBeenCalledWith(
      mockFile,
      mockPresignedData.data[0],
      expect.any(Function)
    );
  });

  it('uploads multiple files successfully', async () => {
    const mockFiles = [
      createMockFile('test1.txt', 'content1'),
      createMockFile('test2.txt', 'content2'),
    ];
    const mockPresignedData = createMockPresignedData(2);

    setupMockUpload(mockPresignedData, ['signed-123', 'signed-456']);

    const { result } = renderHook(() => useS3Upload());

    let uploadResult: any;
    await act(async () => {
      uploadResult = await result.current.uploadFiles(mockFiles);
    });

    expect(result.current.status).toBe('success');
    expect(uploadResult).toEqual([{ key: 'signed-123' }, { key: 'signed-456' }]);
    expect(mockUploadToS3).toHaveBeenCalledTimes(2);
  });

  it('handles upload errors', async () => {
    const mockFile = createMockFile('test.txt');
    const error = new Error('Upload failed');

    mockGetPresignedUrl.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue(error),
    });

    const { result } = renderHook(() => useS3Upload());

    await act(async () => {
      await expect(result.current.uploadFile(mockFile)).rejects.toThrow('Upload failed');
    });

    expect(result.current.status).toBe('error');
  });

  it('updates progress during upload', async () => {
    const mockFile = createMockFile('test.txt');
    const mockPresignedData = createMockPresignedData(1);

    setupMockUpload(mockPresignedData, ['signed-123']);
    mockUploadToS3.mockImplementation((file, presigned, onProgress) => {
      if (onProgress) {
        onProgress(50);
        onProgress(100);
      }
      return Promise.resolve('signed-123');
    });

    const { result } = renderHook(() => useS3Upload());

    await act(async () => {
      await result.current.uploadFile(mockFile);
    });

    expect(result.current.progress).toBe(100);
  });
});
