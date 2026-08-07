import type { IconButtonProps } from '@mui/material/IconButton';

import { m } from 'framer-motion';
import { useBoolean } from 'minimal-shared/hooks';
import { useMemo, useState, useEffect, useCallback } from 'react';

import Tab from '@mui/material/Tab';
import Box from '@mui/material/Box';
import Badge from '@mui/material/Badge';
import Drawer from '@mui/material/Drawer';
import Button from '@mui/material/Button';
import SvgIcon from '@mui/material/SvgIcon';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';

import {
  useMarkAsReadMutation,
  useMarkAllAsReadMutation,
  useLazyGetNotificationsQuery,
} from 'src/pages/common/notifications/api';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { CustomTabs } from 'src/components/custom-tabs';
import { varTap, varHover, transitionTap } from 'src/components/animate';
import { useCompanyStatusNotifications } from 'src/components/notification';

import { useAuthContext } from 'src/auth/hooks';

import { NotificationItem } from './notification-item';

import type { NotificationItemProps } from './notification-item';

// ----------------------------------------------------------------------

export type NotificationsDrawerProps = IconButtonProps & {
  data?: NotificationItemProps['notification'][];
};

// ----------------------------------------------------------------------

function NotificationsDrawerContent({ data = [], sx, ...other }: NotificationsDrawerProps) {
  const { value: open, onFalse: onClose, onTrue: onOpen } = useBoolean();
  const { currentCompany } = useAuthContext();
  const [currentTab, setCurrentTab] = useState('all');
  const [notifications, setNotifications] = useState(
    data.map((item) => ({ ...item, read: false }))
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastFetchedPage, setLastFetchedPage] = useState(0);

  const [fetchNotifications, { data: apiNotifications }] = useLazyGetNotificationsQuery();
  const [markAllAsRead] = useMarkAllAsReadMutation();
  const [markAsRead] = useMarkAsReadMutation();

  // Update notifications when API data is received
  useEffect(() => {
    if (apiNotifications?.notifications && apiNotifications.pagination.page !== lastFetchedPage) {
      const formattedNotifications = apiNotifications.notifications.map((item) => ({
        id: String(item.id),
        title: item.message,
        createdAt: item.created_at,
        isUnRead: !item.read_at,
        type: 'notification' as const,
        category: 'system',
        avatarUrl: null,
        read: !!item.read_at,
      }));

      if (apiNotifications.pagination.page === 1) {
        setNotifications(formattedNotifications);
      } else {
        setNotifications((prev) => [...prev, ...formattedNotifications]);
      }

      setHasMore(apiNotifications.pagination.next !== null);
      setIsLoadingMore(false);
      setLastFetchedPage(apiNotifications.pagination.page);
    }
  }, [apiNotifications, lastFetchedPage]);

  useCompanyStatusNotifications((notificationData) => {
    // Add WebSocket notification to state immediately
    const newNotification = {
      id: String(notificationData.id),
      title: notificationData.message,
      createdAt: notificationData.created_at || new Date().toISOString(),
      isUnRead: true,
      type: 'notification' as const,
      category: 'system',
      avatarUrl: null,
      read: false,
    };

    setNotifications((prev) => {
      const exists = prev.some((n) => n.id === newNotification.id);
      if (exists) return prev;
      return [newNotification, ...prev];
    });

    // Also refetch from database to ensure consistency
    setTimeout(() => {
      fetchNotifications({ page: 1 });
    }, 100);
  });

  // Initial fetch when component mounts
  useEffect(() => {
    fetchNotifications({ page: 1 });
  }, [fetchNotifications]);

  // Refetch notifications when company changes
  useEffect(() => {
    if (currentCompany?.id) {
      fetchNotifications({ page: 1 });
    }
  }, [currentCompany?.id, fetchNotifications]);

  const totalUnread = useMemo(
    () => notifications.filter((n) => n.isUnRead).length,
    [notifications]
  );

  const tabs = [
    { value: 'all', label: 'All', count: notifications.length },
    { value: 'unread', label: 'Unread', count: totalUnread },
  ];

  const handleChangeTab = useCallback((_event: React.SyntheticEvent, newValue: string) => {
    setCurrentTab(newValue);
  }, []);

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isUnRead: false, read: true })));
  };

  const handleArchive = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleMarkAsRead = async (id: string) => {
    await markAsRead(Number(id));
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isUnRead: false, read: true } : n))
    );
  };

  const filteredNotifications = useMemo(() => {
    switch (currentTab) {
      case 'unread':
        return notifications.filter((n) => n.isUnRead && !n.read);
      case 'read':
        return notifications.filter((n) => n.read);
      default:
        return notifications;
    }
  }, [notifications, currentTab]);

  // ----------------------------------------------------------------------

  const renderHead = () => (
    <Box
      sx={{
        py: 2,
        pr: 1,
        pl: 2.5,
        minHeight: 68,
        display: 'flex',
        alignItems: 'center',
      }}
    >
      <Typography variant="h6" sx={{ flexGrow: 1 }}>
        Notifications
      </Typography>

      {!!totalUnread && (
        <Tooltip title="Mark all as read">
          <IconButton color="primary" onClick={handleMarkAllAsRead}>
            <Iconify icon="eva:done-all-fill" />
          </IconButton>
        </Tooltip>
      )}

      <IconButton onClick={onClose} sx={{ display: { xs: 'inline-flex', sm: 'none' } }}>
        <Iconify icon="mingcute:close-line" />
      </IconButton>
    </Box>
  );

  const renderTabs = () => (
    <CustomTabs variant="fullWidth" value={currentTab} onChange={handleChangeTab}>
      {tabs.map((tab) => (
        <Tab
          key={tab.value}
          iconPosition="end"
          value={tab.value}
          label={tab.label}
          icon={
            <Label
              variant={((tab.value === 'all' || tab.value === currentTab) && 'filled') || 'soft'}
              color={(tab.value === 'unread' && 'info') || 'default'}
            >
              {tab.count}
            </Label>
          }
        />
      ))}
    </CustomTabs>
  );

  const handleScroll = useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;

      if (scrollHeight - scrollTop <= clientHeight + 25 && hasMore && !isLoadingMore) {
        setIsLoadingMore(true);
        const nextPage = currentPage + 1;
        setCurrentPage(nextPage);
        fetchNotifications({ page: nextPage });
      }
    },
    [hasMore, isLoadingMore, currentPage, fetchNotifications]
  );

  const renderList = () => (
    <Box
      sx={{
        height: '100%',
        overflow: 'auto',
        '&::-webkit-scrollbar': { width: 6 },
        '&::-webkit-scrollbar-thumb': { bgcolor: 'grey.400', borderRadius: 1 },
      }}
      onScroll={handleScroll}
    >
      <Box component="ul">
        {filteredNotifications.map((notification) => (
          <Box component="li" key={notification.id} sx={{ display: 'flex' }}>
            <NotificationItem
              notification={notification}
              onArchive={() => handleArchive(notification.id)}
              onMarkAsRead={() => handleMarkAsRead(notification.id)}
            />
          </Box>
        ))}
        {isLoadingMore && (
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Loading more...
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );

  // ----------------------------------------------------------------------

  return (
    <>
      <IconButton
        component={m.button}
        whileTap={varTap(0.96)}
        whileHover={varHover(1.04)}
        transition={transitionTap()}
        aria-label="Notifications button"
        onClick={onOpen}
        sx={sx}
        {...other}
      >
        <Badge badgeContent={totalUnread} color="error">
          <SvgIcon>
            {/* https://icon-sets.iconify.design/solar/bell-bing-bold-duotone/ */}
            <path
              fill="currentColor"
              d="M18.75 9v.704c0 .845.24 1.671.692 2.374l1.108 1.723c1.011 1.574.239 3.713-1.52 4.21a25.794 25.794 0 0 1-14.06 0c-1.759-.497-2.531-2.636-1.52-4.21l1.108-1.723a4.393 4.393 0 0 0 .693-2.374V9c0-3.866 3.022-7 6.749-7s6.75 3.134 6.75 7"
              opacity="0.5"
            />
            <path
              fill="currentColor"
              d="M12.75 6a.75.75 0 0 0-1.5 0v4a.75.75 0 0 0 1.5 0zM7.243 18.545a5.002 5.002 0 0 0 9.513 0c-3.145.59-6.367.59-9.513 0"
            />
          </SvgIcon>
        </Badge>
      </IconButton>

      <Drawer
        open={open}
        onClose={onClose}
        anchor="right"
        slotProps={{ backdrop: { invisible: true } }}
        PaperProps={{ sx: { width: 1, maxWidth: 420, display: 'flex', flexDirection: 'column' } }}
      >
        {renderHead()}
        {renderTabs()}
        <Box sx={{ flex: 1, overflow: 'hidden' }}>{renderList()}</Box>
        <Box sx={{ p: 1, borderTop: 1, borderColor: 'divider' }}>
          <Button fullWidth size="large">
            View all
          </Button>
        </Box>
      </Drawer>
    </>
  );
}

export function NotificationsDrawer(props: NotificationsDrawerProps) {
  return <NotificationsDrawerContent {...props} />;
}
