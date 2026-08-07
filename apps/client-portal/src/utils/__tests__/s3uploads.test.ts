import { it, vi, expect, describe, beforeEach } from 'vitest';

import { uploadToS3, computeChecksum } from '../s3uploads';

// Mock CryptoJS
vi.mock('crypto-js', () => ({
  default: {
    lib: {
      WordArray: {
        create: vi.fn(() => 'mock-word-array'),
      },
    },
    MD5: vi.fn(() => ({
      toString: vi.fn(() => 'mock-hash-base64'),
    })),
    enc: {
      Base64: 'base64',
    },
  },
}));

// Mock XMLHttpRequest
const mockXHR = {
  open: vi.fn(),
  setRequestHeader: vi.fn(),
  send: vi.fn(),
  status: 200,
  onload: null as (() => void) | null,
  onerror: null as (() => void) | null,
  upload: {
    onprogress: null as ((event: ProgressEvent) => void) | null,
  },
};

Object.defineProperty(globalThis, 'XMLHttpRequest', {
  writable: true,
  value: vi.fn(() => mockXHR),
});

describe('s3uploads utils', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockXHR.status = 200;
  });

  describe('computeChecksum', () => {
    it('computes MD5 checksum for file', async () => {
      const mockFile = {
        arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)),
      } as unknown as File;

      const result = await computeChecksum(mockFile);

      expect(result).toBe('mock-hash-base64');
      expect(mockFile.arrayBuffer).toHaveBeenCalled();
    });

    it('handles file reading errors', async () => {
      const mockFile = {
        arrayBuffer: vi.fn().mockRejectedValue(new Error('Read error')),
      } as unknown as File;

      await expect(computeChecksum(mockFile)).rejects.toThrow('Read error');
    });
  });

  describe('uploadToS3', () => {
    const mockFile = new File(['test content'], 'test.txt', { type: 'text/plain' });
    const mockPresignedData = {
      direct_upload: {
        url: 'https://s3.amazonaws.com/bucket/key',
        headers: {
          'Content-Type': 'text/plain',
          'Content-MD5': 'mock-md5',
          'Content-Disposition': 'attachment; filename="test.txt"',
          'x-amz-checksum': 'test-checksum',
        },
      },
      signed_id: 'signed-123',
      key: 'test-key',
    };

    it('uploads file successfully with status 200', async () => {
      mockXHR.status = 200;

      const uploadPromise = uploadToS3(mockFile, mockPresignedData);

      // Simulate successful upload
      setTimeout(() => {
        if (mockXHR.onload) mockXHR.onload();
      }, 0);

      const result = await uploadPromise;

      expect(result).toBe('signed-123');
      expect(mockXHR.open).toHaveBeenCalledWith('PUT', 'https://s3.amazonaws.com/bucket/key', true);
      expect(mockXHR.setRequestHeader).toHaveBeenCalledWith('Content-Type', 'text/plain');
      expect(mockXHR.setRequestHeader).toHaveBeenCalledWith('x-amz-checksum', 'test-checksum');
      expect(mockXHR.send).toHaveBeenCalledWith(mockFile);
    });

    it('uploads file successfully with status 204', async () => {
      mockXHR.status = 204;

      const uploadPromise = uploadToS3(mockFile, mockPresignedData);

      setTimeout(() => {
        if (mockXHR.onload) mockXHR.onload();
      }, 0);

      const result = await uploadPromise;
      expect(result).toBe('signed-123');
    });

    it('rejects on upload failure with error status', async () => {
      mockXHR.status = 403;

      const uploadPromise = uploadToS3(mockFile, mockPresignedData);

      setTimeout(() => {
        if (mockXHR.onload) mockXHR.onload();
      }, 0);

      await expect(uploadPromise).rejects.toThrow('Upload failed with status 403');
    });

    it('rejects on network error', async () => {
      const uploadPromise = uploadToS3(mockFile, mockPresignedData);

      setTimeout(() => {
        if (mockXHR.onerror) mockXHR.onerror();
      }, 0);

      await expect(uploadPromise).rejects.toThrow('Upload failed');
    });

    it('sets all headers from presigned data', async () => {
      const presignedDataWithMultipleHeaders = {
        direct_upload: {
          url: 'https://s3.amazonaws.com/bucket/key',
          headers: {
            'Content-Type': 'application/json',
            'Content-MD5': 'mock-md5',
            'Content-Disposition': 'attachment; filename="test.txt"',
            'x-amz-checksum': 'checksum-value',
            'x-amz-meta-custom': 'custom-value',
          },
        },
        signed_id: 'signed-456',
        key: 'test-key-2',
      };

      const uploadPromise = uploadToS3(mockFile, presignedDataWithMultipleHeaders);

      setTimeout(() => {
        if (mockXHR.onload) mockXHR.onload();
      }, 0);

      await uploadPromise;

      expect(mockXHR.setRequestHeader).toHaveBeenCalledWith('Content-Type', 'application/json');
      expect(mockXHR.setRequestHeader).toHaveBeenCalledWith('x-amz-checksum', 'checksum-value');
      expect(mockXHR.setRequestHeader).toHaveBeenCalledWith('x-amz-meta-custom', 'custom-value');
    });
  });
});
