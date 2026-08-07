import { useCallback } from 'react';

import { downloadByUrl, downloadByFile } from 'src/utils/download/index';

import { toast } from 'src/components/snackbar';

// ----------------------------------------------------------------------
export function useDownloader() {
  const handleDownload = (promise: Promise<void>) =>
    promise
      .then(() => {
        toast.success('Download successful!', {
          position: 'top-right',
        });
      })
      .catch((error) => {
        console.error('Download failed:', error);
        toast.error('Download failed', {
          position: 'top-right',
        });
      });

  const downloadUrl = useCallback(
    (url: string, fileName: string) => handleDownload(downloadByUrl(url, fileName)),
    []
  );

  const downloadFile = useCallback(
    (file: File | Blob, fileName: string) => handleDownload(downloadByFile(file, fileName)),
    []
  );

  return { downloadUrl, downloadFile };
}
