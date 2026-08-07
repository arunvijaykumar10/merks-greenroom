import type { PreSignedData } from 'src/pages/common/companies/types';

import _ from 'lodash';
import CryptoJS from 'crypto-js';

import { CONFIG } from 'src/global-config';

export const computeChecksum = async (file: File): Promise<string> => {
  const fileBuffer = await file.arrayBuffer();
  const wordArray = CryptoJS.lib.WordArray.create(fileBuffer);
  const hash = CryptoJS.MD5(wordArray).toString(CryptoJS.enc.Base64);
  return hash;
};

export const uploadToS3 = async (
  file: File,
  presignedData: PreSignedData,
  onProgress?: (progress: number) => void
): Promise<string> => {
  const { direct_upload, signed_id } = presignedData;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', direct_upload.url, true);

    // Set headers from the response
    _.forOwn(direct_upload.headers, (value, key) => {
      xhr.setRequestHeader(key, value);
    });

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        const progress = Math.round((evt.loaded / evt.total) * 100);
        onProgress(progress);
      }
    };

    xhr.onload = () => {
      if (xhr.status === 200 || xhr.status === 204) {
        resolve(signed_id);
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    };

    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.send(file);
  });
};

export const getImageUrl = ({ signedId, fileName }: { signedId: string; fileName: string }) =>
  `${CONFIG.apiHost}/rails/active_storage/blobs/redirect/${signedId}/${fileName}`;
