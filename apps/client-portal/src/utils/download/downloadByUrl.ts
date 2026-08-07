export const downloadByUrl = (url: string, fileName: string): Promise<void> =>
  new Promise((resolve, reject) => {
    try {
      if (!url || !fileName) {
        reject(new Error('URL and fileName are required'));
        return;
      }

      // Fetch the file and create blob URL to force download
      fetch(url)
        .then((response) => {
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          return response.blob();
        })
        .then((blob) => {
          const blobUrl = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = fileName;
          link.style.display = 'none';

          document.body.appendChild(link);
          link.click();
          link.remove();

          // Clean up blob URL
          URL.revokeObjectURL(blobUrl);
          resolve();
        })
        .catch((error) => {
          reject(error instanceof Error ? error : new Error(String(error)));
        });
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
