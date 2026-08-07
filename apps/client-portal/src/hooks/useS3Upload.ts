import _ from 'lodash';
import { useState } from 'react';

import { uploadToS3, computeChecksum } from 'src/utils/s3uploads';

import { useGetPresignedUrlMutation } from 'src/pages/common/api';

export function useS3Upload() {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [getPresignedUrl] = useGetPresignedUrlMutation();

  const uploadFiles = async (files: File[]) => {
    try {
      setProgress(1);
      setStatus('uploading');

      const fileParams = await Promise.all(
        files.map(async (file) => ({
          filename: file.name,
          byte_size: file.size,
          checksum: await computeChecksum(file),
          content_type: file.type,
        }))
      );

      setProgress(5);

      const presignedResult = await getPresignedUrl({ files: fileParams }).unwrap();
      setProgress(10);
      const presignedDataArray = presignedResult.data;

      const fileProgresses = _.fill(new Array(files.length), 0);

      const updateTotalProgress = () => {
        const s3Progress = Math.round(_.mean(fileProgresses));
        const totalProgress = 10 + Math.round(s3Progress * 0.9);
        setProgress(totalProgress);
      };

      const uploadPromises = _.map(files, (file, index) => {
        const onFileProgress = (fileProgress: number) => {
          fileProgresses[index] = fileProgress;
          updateTotalProgress();
        };
        return uploadToS3(file, presignedDataArray[index], onFileProgress);
      });

      const signedIds = await Promise.all(uploadPromises);
      setStatus('success');
      return _.map(signedIds, (key) => ({ key }));
    } catch (err) {
      console.error('Upload failed:', err);
      setStatus('error');
      throw err;
    }
  };

  const uploadFile = async (file: File) => {
    const results = await uploadFiles([file]);
    return results[0];
  };

  return { progress, status, uploadFiles, uploadFile };
}
