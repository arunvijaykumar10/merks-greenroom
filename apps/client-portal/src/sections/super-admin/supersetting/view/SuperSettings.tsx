import { useState } from 'react';

import { alpha, useTheme } from '@mui/material/styles';
import {
  Box,
  Card,
  Chip,
  Stack,
  Alert,
  Paper,
  Button,
  Avatar,
  Container,
  Typography,
  LinearProgress,
} from '@mui/material';

import { useDownloader } from 'src/hooks/useDownloader';

import { DashboardContent } from 'src/layouts/dashboard';

import { Upload } from 'src/components/upload';
import { Iconify } from 'src/components/iconify';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

// ----------------------------------------------------------------------

export function SupersettingView() {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { downloadUrl } = useDownloader();
  const theme = useTheme();

  const handleDownloadTemplate = () => {
    const csvContent =
      'union_name,union_code,description\nSample Union,SU001,Sample union description';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    downloadUrl(url, 'union_config_template.csv');
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setUploadProgress(0);
      const file = acceptedFiles[0];

      // Simulate upload progress
      const interval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            setUploadedFile(file);
            return 100;
          }
          return prev + 10;
        });
      }, 100);
    }
  };

  const handleFileDelete = () => {
    setUploadedFile(null);
    setUploadProgress(0);
  };

  const handleDownloadUploadedFile = () => {
    if (uploadedFile) {
      const url = URL.createObjectURL(uploadedFile);
      downloadUrl(url, uploadedFile.name);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <DashboardContent maxWidth="lg">
      <Container maxWidth="lg">
        <CustomBreadcrumbs heading="Union Configuration" sx={{ mb: { xs: 3, md: 5 } }} />

        <Stack spacing={4} direction={{ xs: 'column', lg: 'row' }}>
          {/* Download Template Section */}
          <Card
            elevation={0}
            sx={{
              flex: 1,
              border: `1px solid ${alpha(theme.palette.info.main, 0.12)}`,
              borderRadius: 3,
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: theme.customShadows.z20,
                borderColor: alpha(theme.palette.info.main, 0.24),
              },
            }}
          >
            <Box
              sx={{
                p: 0.5,
                background: `linear-gradient(135deg, ${alpha(theme.palette.info.main, 0.08)} 0%, ${alpha(theme.palette.info.main, 0.02)} 100%)`,
                borderRadius: '12px 12px 0 0',
              }}
            >
              <Box sx={{ p: 3 }}>
                <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
                  <Avatar
                    sx={{
                      bgcolor: alpha(theme.palette.info.main, 0.1),
                      color: 'info.main',
                      width: 48,
                      height: 48,
                    }}
                  >
                    <Iconify icon="solar:download-bold-duotone" width={24} />
                  </Avatar>
                  <Box>
                    <Typography variant="h5" sx={{ fontWeight: 600, mb: 0.5 }}>
                      Template Download
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Get the structured template file
                    </Typography>
                  </Box>
                </Stack>
              </Box>
            </Box>

            <Box sx={{ p: 3, pt: 0 }}>
              <Alert
                severity="info"
                variant="outlined"
                sx={{
                  mb: 3,
                  borderRadius: 2,
                  bgcolor: alpha(theme.palette.info.main, 0.04),
                  '& .MuiAlert-icon': { fontSize: 20 },
                }}
              >
                <Typography variant="body2">
                  <strong>Pro Tip:</strong> Review the sample file structure before uploading your
                  data for seamless processing.
                </Typography>
              </Alert>

              <Button
                variant="contained"
                size="large"
                fullWidth
                startIcon={<Iconify icon="solar:download-bold" />}
                onClick={handleDownloadTemplate}
                sx={{
                  py: 1.5,
                  borderRadius: 2,
                  textTransform: 'none',
                  fontSize: '1rem',
                  fontWeight: 600,
                  boxShadow: theme.customShadows.primary,
                  '&:hover': {
                    boxShadow: theme.customShadows.z24,
                  },
                }}
              >
                Download Template
              </Button>

              <Stack direction="row" spacing={1} sx={{ mt: 2, justifyContent: 'center' }}>
                <Chip
                  icon={<Iconify icon="vscode-icons:file-type-csv" width={14} />}
                  label="CSV Format"
                  size="small"
                  variant="outlined"
                  color="info"
                />
                <Chip
                  icon={<Iconify icon="vscode-icons:file-type-excel" width={14} />}
                  label="Excel Format"
                  size="small"
                  variant="outlined"
                  color="info"
                />
              </Stack>
            </Box>
          </Card>

          <Card
            elevation={0}
            sx={{
              flex: 1,
              border: `1px solid ${alpha(theme.palette.success.main, 0.12)}`,
              borderRadius: 3,
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: theme.customShadows.z20,
                borderColor: alpha(theme.palette.success.main, 0.24),
              },
            }}
          >
            <Box
              sx={{
                p: 0.5,
                background: `linear-gradient(135deg, ${alpha(theme.palette.success.main, 0.08)} 0%, ${alpha(theme.palette.success.main, 0.02)} 100%)`,
                borderRadius: '12px 12px 0 0',
              }}
            >
              <Box sx={{ p: 3 }}>
                <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
                  <Avatar
                    sx={{
                      bgcolor: alpha(theme.palette.success.main, 0.1),
                      color: 'success.main',
                      width: 48,
                      height: 48,
                    }}
                  >
                    <Iconify icon="solar:upload-bold-duotone" width={24} />
                  </Avatar>
                  <Box>
                    <Typography variant="h5" sx={{ fontWeight: 600, mb: 0.5 }}>
                      File Upload
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Upload your configuration file
                    </Typography>
                  </Box>
                </Stack>
              </Box>
            </Box>

            <Box sx={{ p: 3, pt: 0 }}>
              <Stack
                direction="row"
                spacing={1}
                sx={{ mb: 3, justifyContent: 'center', flexWrap: 'wrap' }}
              >
                <Chip
                  icon={<Iconify icon="vscode-icons:file-type-excel" width={14} />}
                  label="Excel (.xlsx)"
                  size="small"
                  color="primary"
                  variant="outlined"
                />
                <Chip
                  icon={<Iconify icon="vscode-icons:file-type-csv" width={14} />}
                  label="CSV (.csv)"
                  size="small"
                  color="primary"
                  variant="outlined"
                />
                <Chip
                  icon={<Iconify icon="solar:database-bold" width={14} />}
                  label="Max 5MB"
                  size="small"
                  variant="outlined"
                />
              </Stack>

              <Box sx={{ mb: 3 }}>
                <Upload
                  value={uploadedFile}
                  onDrop={handleFileUpload}
                  onDelete={handleFileDelete}
                  accept={{
                    'text/csv': ['.csv'],
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
                  }}
                  maxSize={5 * 1024 * 1024}
                  sx={{
                    borderRadius: 2,
                    border: `2px dashed ${alpha(theme.palette.success.main, 0.32)}`,
                    bgcolor: alpha(theme.palette.success.main, 0.04),
                    '&:hover': {
                      border: `2px dashed ${theme.palette.success.main}`,
                      bgcolor: alpha(theme.palette.success.main, 0.08),
                    },
                  }}
                />
              </Box>

              {uploadProgress > 0 && uploadProgress < 100 && (
                <Box sx={{ mb: 2 }}>
                  <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                      Uploading...
                    </Typography>
                    <Typography variant="body2" color="primary.main" sx={{ fontWeight: 600 }}>
                      {uploadProgress}%
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={uploadProgress}
                    sx={{
                      borderRadius: 1,
                      height: 6,
                      bgcolor: alpha(theme.palette.primary.main, 0.12),
                    }}
                  />
                </Box>
              )}

              {uploadedFile && (
                <Paper
                  elevation={0}
                  sx={{
                    p: 3,
                    bgcolor: alpha(theme.palette.success.main, 0.08),
                    border: `1px solid ${alpha(theme.palette.success.main, 0.24)}`,
                    borderRadius: 2,
                  }}
                >
                  <Stack spacing={2}>
                    <Alert
                      severity="success"
                      variant="filled"
                      sx={{
                        borderRadius: 1.5,
                        '& .MuiAlert-icon': { fontSize: 20 },
                      }}
                    >
                      <Typography variant="body2">
                        <strong>Perfect!</strong> &ldquo;{uploadedFile.name}&rdquo; uploaded
                        successfully and ready for processing.
                      </Typography>
                    </Alert>

                    <Button
                      variant="outlined"
                      startIcon={<Iconify icon="solar:download-bold" />}
                      onClick={handleDownloadUploadedFile}
                      sx={{
                        borderRadius: 1.5,
                        textTransform: 'none',
                        fontWeight: 500,
                        borderColor: alpha(theme.palette.success.main, 0.48),
                        color: 'success.main',
                        '&:hover': {
                          borderColor: 'success.main',
                          bgcolor: alpha(theme.palette.success.main, 0.08),
                        },
                      }}
                    >
                      Download File
                    </Button>
                  </Stack>
                </Paper>
              )}
            </Box>
          </Card>
        </Stack>
      </Container>
    </DashboardContent>
  );
}
