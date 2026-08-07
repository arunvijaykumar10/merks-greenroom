export const downloadByFile = (file: File | Blob, fileName: string): Promise<void> =>
  new Promise((resolve, reject) => {
    try {
      if (!file || !fileName) {
        reject(new Error('File and fileName are required'));
        return;
      }

      const url = globalThis.URL.createObjectURL(file);
      const link = document.createElement('a');

      link.href = url;
      link.download = fileName;
      link.style.display = 'none';

      document.body.appendChild(link);
      link.click();
      link.remove();

      // cleanup
      setTimeout(() => {
        globalThis.URL.revokeObjectURL(url);
      }, 1000);

      resolve();
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
