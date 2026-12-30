import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppNotification } from '../types/index';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchNotifications = async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      setLoading(true);
      const res = await api.notifications.getAll();
      if (res && res.success && Array.isArray(res.notifications)) {
        // Backend already performs 6-point validation (subscriptionActive, channel, event/reminder,
        // non-expired status, evaluateSubscriptionMatch on selectedCategories/selectedExams, and Eligible check)
        setNotifications(res.notifications);
        const count =
          typeof res.unreadCount === 'number'
            ? res.unreadCount
            : res.notifications.filter((n: AppNotification) => !n.read).length;
        setUnreadCount(count);
      }
    } catch (err) {
      console.warn('Notifications temporarily unavailable:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 60000);
      return () => clearInterval(interval);
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [
    user?._id,
    user?.educationLevel,
    user?.state,
    JSON.stringify(user?.selectedCategories || []),
    JSON.stringify(user?.selectedExams || []),
    JSON.stringify(user?.notificationPreferences || {})
  ]);

  const markAsRead = async (id: string) => {
    try {
      setNotifications(prev =>
        prev.map(n => (n._id === id ? { ...n, read: true } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
      await api.notifications.markAsRead(id);
    } catch (err) {
      console.warn('Error syncing read status with server:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
      await api.notifications.markAllAsRead();
    } catch (err) {
      console.warn('Error syncing mark-all read status with server:', err);
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
