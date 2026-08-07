import _ from 'lodash';
import { useEffect, type SyntheticEvent } from 'react';

import { Box, alpha, TextField, Typography, Autocomplete } from '@mui/material';

import { dispatch } from 'src/redux/store';
import { setCompany } from 'src/redux/slice/app';

import { Iconify } from 'src/components/iconify';

import { useAuthContext } from 'src/auth/hooks';

type OptionType = {
  id: string | number;
  name: string;
  type: 'admin' | 'company' | 'action';
};

export const CompanySwitcher = () => {
  const { user, currentCompany, loading, accessibleCompanies, switchCompany } = useAuthContext();

  const isSuperAdmin = user?.user?.super_admin ?? false;

  useEffect(() => {
    if (_.isNull(currentCompany) && !isSuperAdmin && !loading) {
      dispatch(setCompany({ id: 'all-companies', name: 'All Companies', type: 'admin' as const }));
    }
  }, [currentCompany, isSuperAdmin, loading]);

  const options = [
    ...(isSuperAdmin
      ? []
      : [
          {
            id: 'all-companies',
            name: 'All Companies',
            type: 'admin' as const,
          },
        ]),
    ..._.sortBy(
      accessibleCompanies.map((company) => ({
        id: company.id,
        name: company.name,
        type: 'company' as const,
      })),
      'id'
    ),
    {
      id: 'add-new-company',
      name: 'Add New Company',
      type: 'action' as const,
    },
  ];

  const getCurrentValue = () => {
    const currentId = currentCompany?.id;

    if (currentId === 'all-companies')
      return { id: 'all-companies', name: 'All Companies', type: 'admin' as const };

    if (currentId === 'add-new-company')
      return { id: 'add-new-company', name: 'Add New Company', type: 'action' as const };

    if (currentCompany && _.isNumber(currentCompany.id))
      return { id: currentCompany.id, name: currentCompany.name, type: 'company' as const };

    if (!isSuperAdmin)
      return { id: 'all-companies', name: 'All Companies', type: 'admin' as const };

    return null;
  };

  const handleChange = async (_event: SyntheticEvent, newValue: OptionType | null) => {
    if (!newValue) return;
    await switchCompany?.(newValue.id);
  };

  return (
    <Box sx={{ maxWidth: 250, width: '100%' }}>
      <Autocomplete
        value={getCurrentValue()}
        onChange={handleChange}
        options={options}
        getOptionLabel={(option) => option?.name || ''}
        isOptionEqualToValue={(option, value) => option?.id === value?.id}
        getOptionKey={(option) => `${option.type}-${option.id}`}
        filterOptions={(availableOpts, { inputValue }) => {
          const currentValue = currentCompany?.id;
          const filtered = availableOpts.filter(
            (option) =>
              option.name.toLowerCase().includes(inputValue.toLowerCase()) &&
              option.id !== currentValue
          );
          return filtered;
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            slotProps={{
              input: {
                ...params.InputProps,
                startAdornment: (
                  <Box sx={{ display: 'flex', alignItems: 'center', mr: 1 }}>
                    <Iconify
                      icon="solar:case-minimalistic-bold"
                      width={20}
                      sx={{ color: 'text.secondary' }}
                    />
                  </Box>
                ),
              },
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                minHeight: 48,
                borderRadius: 1,
                backgroundColor: 'background.paper',
                border: (theme) => `1px solid ${alpha(theme.palette.grey[500], 0.12)}`,
                transition: 'all 0.2s ease-in-out',
                '&:hover': {
                  borderColor: 'primary.main',
                  boxShadow: (theme) => `0 0 0 2px ${alpha(theme.palette.primary.main, 0.08)}`,
                },
                '&.Mui-focused': {
                  borderColor: 'primary.main',
                  boxShadow: (theme) => `0 0 0 2px ${alpha(theme.palette.primary.main, 0.12)}`,
                },
                '& .MuiOutlinedInput-notchedOutline': {
                  border: 'none',
                },
              },
            }}
          />
        )}
        renderOption={(props, option) => {
          const { key, ...otherProps } = props;
          return (
            <Box
              component="li"
              key={`${option.type}-${option.id}-${key}`}
              {...otherProps}
              sx={{
                px: 2,
                py: 1.5,
                borderRadius: 1,
                mx: 1,
                my: 0.5,
                minHeight: 'auto',
                whiteSpace: 'normal',
                transition: 'all 0.15s ease',
                '&:hover': {
                  backgroundColor: (theme) => alpha(theme.palette.primary.main, 0.08),
                  transform: 'translateX(4px)',
                },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, width: '100%' }}>
                {option.type === 'action' && (
                  <Box
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: 1.5,
                      backgroundColor: (theme) => alpha(theme.palette.success.main, 0.12),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Iconify
                      icon="solar:add-circle-bold"
                      width={18}
                      sx={{ color: 'success.main' }}
                    />
                  </Box>
                )}
                {option.type === 'admin' && (
                  <Box
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: 1.5,
                      backgroundColor: (theme) => alpha(theme.palette.primary.main, 0.12),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Iconify
                      icon="mingcute:dot-grid-fill"
                      width={18}
                      sx={{ color: 'primary.main' }}
                    />
                  </Box>
                )}
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 500,
                      color: (() => {
                        if (option.type === 'action') return 'success.main';
                        if (option.type === 'admin') return 'primary.main';
                        return 'text.primary';
                      })(),
                      whiteSpace: 'normal',
                      wordBreak: 'break-word',
                      lineHeight: 1.4,
                      maxWidth: '100%',
                    }}
                  >
                    {option.name}
                  </Typography>
                </Box>
              </Box>
            </Box>
          );
        }}
      />
    </Box>
  );
};
