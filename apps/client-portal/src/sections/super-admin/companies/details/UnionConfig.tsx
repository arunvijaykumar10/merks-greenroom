import type { Company } from 'src/pages/common/companies/types';

import _ from 'lodash';

import {
  Box,
  Card,
  Alert,
  Stack,
  Tooltip,
  CardHeader,
  Typography,
  CardContent,
} from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface UnionConfigCardProps {
  unionConfigs?: Company['union_configs'];
  color?: string;
}

export const UnionConfig = ({ unionConfigs, color = 'primary' }: UnionConfigCardProps) => {
  const truncateText = (text: string, maxLength: number = 35) =>
    text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;

  const hasMultipleUnions = unionConfigs && unionConfigs.length > 1;

  return (
    <Card
      elevation={1}
      sx={{
        height: '100%',
        background: `linear-gradient(135deg, ${color}.50 0%, transparent 100%)`,
      }}
    >
      <CardHeader
        avatar={
          <Iconify icon="solar:users-group-rounded-bold" color={`${color}.main`} width={24} />
        }
        title={
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
              Union Information
            </Typography>
            {hasMultipleUnions && (
              <Typography variant="caption" color="text.secondary">
                ({unionConfigs.length} unions)
              </Typography>
            )}
          </Box>
        }
      />
      <CardContent>
        {!unionConfigs?.length && (
          <Alert
            severity="warning"
            sx={{
              mb: 2,
              bgcolor: `${color}.100`,
              border: 1,
              borderColor: `${color}.200`,
            }}
          >
            Union Details not Configured
          </Alert>
        )}
        <Stack spacing={2}>
          {unionConfigs?.map((unionConfig, index) => {
            const {
              union_name,
              union_type,
              agreement_type,
              agreement_type_level,
              agreement_type_configuration,
            } = unionConfig;
            const { employer_id, production_title, business_representative } =
              agreement_type_configuration || {};

            return (
              <Box
                key={`${union_name}-${union_type}-${agreement_type}`}
                sx={{
                  flex: 1,
                  minWidth: 200,
                  p: hasMultipleUnions ? 2 : 0,
                  border: hasMultipleUnions ? 1 : 0,
                  borderColor: 'divider',
                  borderRadius: hasMultipleUnions ? 1 : 0,
                  bgcolor: hasMultipleUnions ? 'background.paper' : 'transparent',
                }}
              >
                {hasMultipleUnions && (
                  <Typography variant="subtitle2" sx={{ mb: 1.5, color: 'primary.main' }}>
                    {union_name}
                  </Typography>
                )}
                <Stack spacing={{ xs: 1.5, sm: 2 }}>
                  {union_type === 'non-union' && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Union Status
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 500 }}>
                        {_.startCase(union_type)}
                      </Typography>
                    </Box>
                  )}
                  {agreement_type && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Agreement Type
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 500 }}>
                        {_.startCase(agreement_type)}
                      </Typography>
                    </Box>
                  )}
                  {agreement_type_level && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Agreement Level
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 500 }}>
                        {agreement_type_level}
                      </Typography>
                    </Box>
                  )}

                  {!_.isEmpty(agreement_type_configuration) && (
                    <Stack spacing={{ xs: 1, sm: 1.5 }}>
                      {employer_id && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            AEA Employer ID
                          </Typography>
                          <Tooltip title={employer_id} arrow>
                            <Typography variant="body2" sx={{ cursor: 'pointer' }}>
                              {truncateText(employer_id)}
                            </Typography>
                          </Tooltip>
                        </Box>
                      )}
                      {production_title && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            AEA Production Title
                          </Typography>
                          <Tooltip title={production_title} arrow>
                            <Typography variant="body2" sx={{ cursor: 'pointer' }}>
                              {truncateText(production_title)}
                            </Typography>
                          </Tooltip>
                        </Box>
                      )}
                      {business_representative && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            AEA Business Representative
                          </Typography>
                          <Tooltip title={business_representative} arrow>
                            <Typography variant="body2" sx={{ cursor: 'pointer' }}>
                              {truncateText(business_representative)}
                            </Typography>
                          </Tooltip>
                        </Box>
                      )}
                    </Stack>
                  )}
                </Stack>
              </Box>
            );
          })}
        </Stack>
      </CardContent>
    </Card>
  );
};
