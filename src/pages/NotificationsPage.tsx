import React from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Clock,
  Award,
  Sparkles,
  Settings,
  FileText,
  Calendar,
  ExternalLink,
  AlertCircle,
  Trophy,
  MessageSquareHeart
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { NotificationType } from '../types/index';
import { sanitizeOfficialUrl } from '../utils/safeLinks';

export const NotificationsPage: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, loading } = useNotifications();

  const getIconForType = (type: NotificationType) => {
    switch (type) {
      case 'DEADLINE_REMINDER':
      case 'SAVED_OPPORTUNITY_DEADLINE':
        return <Clock className="w-4 h-4 text-amber-600" />;
      case 'NEW_OPPORTUNITY':
      case 'APPLICATION_OPEN':
        return <Sparkles className="w-4 h-4 text-emerald-600" />;
      case 'ADMIT_CARD':
        return <FileText className="w-4 h-4 text-indigo-600" />;
      case 'EXAM_DATE':
        return <Calendar className="w-4 h-4 text-purple-600" />;
      case 'RESULT_PUBLISHED':
        return <Trophy className="w-4 h-4 text-emerald-700" />;
      case 'OFFICIAL_CORRECTION':
        return <AlertCircle className="w-4 h-4 text-rose-600" />;
      case 'ADMIN_FEEDBACK_ALERT':
        return <MessageSquareHeart className="w-4 h-4 text-[#582C83]" />;
      case 'OPPORTUNITY_UPDATE':
      default:
        return <Award className="w-4 h-4 text-blue-600" />;
    }
  };

  const getStatusBadgeClasses = (status?: string) => {
    switch (status) {
      case 'Closing Soon':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      case 'Applications Open':
      case 'Active':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Upcoming':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'Result Published':
        return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'Closed':
        return 'bg-slate-100 text-slate-600 border-slate-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Notifications & Deadline Reminders
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Personalized alerts delivered only for your subscribed categories, target competitive exams, and strictly verified eligible opportunities.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            to="/settings"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#582C83] bg-purple-50 border border-purple-200 rounded-lg hover:bg-purple-100 transition-colors shadow-2xs"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Manage Subscriptions</span>
          </Link>

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-xs"
            >
              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Mark all as read</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white p-4 rounded-xl border border-slate-200 animate-pulse space-y-2">
              <div className="h-4 bg-slate-200 rounded w-1/3"></div>
              <div className="h-3 bg-slate-100 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      ) : notifications.length > 0 ? (
        <div className="space-y-3">
          {notifications.map((notif) => {
            const oppTitle = notif.opportunityTitle || notif.opportunity?.title;
            const oppCategory = notif.category || notif.opportunityType || notif.opportunity?.type;
            const oppSubcategory = notif.subcategory || notif.opportunity?.subcategory || notif.opportunity?.examName;
            const rawSourceUrl = notif.officialSourceUrl || notif.opportunity?.officialSourceUrl;
            const rawAppUrl =
              notif.officialApplicationUrl ||
              notif.opportunity?.officialApplicationUrl ||
              rawSourceUrl;
            const sourceUrl = rawSourceUrl ? sanitizeOfficialUrl(rawSourceUrl) : undefined;
            const appUrl = rawAppUrl ? sanitizeOfficialUrl(rawAppUrl) : undefined;
            const srcName = notif.officialSourceName || notif.opportunity?.officialSourceName;
            const verifiedDate = notif.lastVerified || notif.opportunity?.lastVerified;
            const currentStatus = notif.currentStatus || notif.opportunity?.effectiveStatus || notif.opportunity?.status;
            const publishedDate = notif.publishedDate || notif.opportunity?.publishedDate;

            return (
              <div
                key={notif._id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col gap-3.5 ${
                  notif.read
                    ? 'bg-white border-slate-200 text-slate-600'
                    : 'bg-emerald-50/40 border-emerald-300 shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-white border border-slate-200 shrink-0 mt-0.5">
                      {getIconForType(notif.type)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className={`text-sm font-bold ${notif.read ? 'text-slate-800' : 'text-slate-950'}`}>
                          {notif.title}
                        </h3>
                        {!notif.read && (
                          <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0"></span>
                        )}
                        {oppCategory && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-[#582C83] border border-purple-200">
                            {oppCategory}
                          </span>
                        )}
                        {oppSubcategory && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200">
                            {oppSubcategory}
                          </span>
                        )}
                        {currentStatus && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${getStatusBadgeClasses(currentStatus)}`}>
                            {currentStatus}
                          </span>
                        )}
                        {notif.eligibilityStatus && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                            {notif.eligibilityStatus}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                        {notif.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!notif.read && (
                      <button
                        onClick={() => markAsRead(notif._id)}
                        className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                </div>

                {/* Itemized Notification Attributes */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100 text-[11px] bg-slate-50/70 p-3 rounded-xl">
                  {oppTitle && (
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Exam / Opportunity Name</span>
                      <span className="font-semibold text-slate-800 line-clamp-1">{oppTitle}</span>
                    </div>
                  )}

                  {notif.whyMatched && (
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Subscription Match</span>
                      <span className="font-medium text-slate-700 line-clamp-1">{notif.whyMatched}</span>
                    </div>
                  )}

                  {publishedDate && (
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Published Date</span>
                      <span className="font-medium text-slate-700">{publishedDate}</span>
                    </div>
                  )}

                  {notif.applicationOpeningDate && (
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Opening Date</span>
                      <span className="font-medium text-slate-700">{notif.applicationOpeningDate}</span>
                    </div>
                  )}

                  {notif.applicationDeadline && (
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Official Deadline</span>
                      <span className="font-semibold text-rose-700">{notif.applicationDeadline}</span>
                    </div>
                  )}

                  {notif.daysRemaining !== undefined && (
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Days Remaining</span>
                      <span className={`font-bold ${notif.daysRemaining <= 3 ? 'text-rose-700' : 'text-amber-700'}`}>
                        {notif.daysRemaining === 0 ? 'Closes Today' : `${notif.daysRemaining} days left`}
                      </span>
                    </div>
                  )}

                  {srcName && (
                    <div className="col-span-2 sm:col-span-1">
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Official Source</span>
                      <span className="font-medium text-slate-700 truncate block" title={srcName}>{srcName}</span>
                      {verifiedDate && (
                        <span className="text-[10px] text-slate-400 block">Last Verified: {verifiedDate}</span>
                      )}
                    </div>
                  )}
                </div>

                {/* Quick Link Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] text-slate-400 font-mono">
                    Alert ID: {notif._id} · {new Date(notif.createdAt).toLocaleDateString()} at {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {sourceUrl && (
                      <a
                        href={sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                      >
                        <span>Official Source</span>
                        <ExternalLink className="w-3 h-3 text-slate-400" />
                      </a>
                    )}
                    {appUrl && (
                      <a
                        href={appUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <span>Apply / Official Portal</span>
                        <ExternalLink className="w-3 h-3 text-slate-300" />
                      </a>
                    )}
                    {notif.type === 'ADMIN_FEEDBACK_ALERT' && (
                      <Link
                        to="/admin"
                        onClick={() => {
                          if (!notif.read) markAsRead(notif._id);
                        }}
                        className="px-3 py-1.5 text-xs font-bold text-white bg-[#582C83] hover:bg-purple-900 rounded-lg transition-colors"
                      >
                        Review in Admin Center
                      </Link>
                    )}
                    {notif.opportunityId && (
                      <Link
                        to={`/opportunities/${notif.opportunityId}`}
                        onClick={() => {
                          if (!notif.read) markAsRead(notif._id);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                      >
                        Platform Details
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Bell className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-slate-800">No matching notifications right now</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            You receive alerts only for active opportunities that match both your verified eligibility profile and your selected notification subscriptions.
          </p>
          <div className="pt-2">
            <Link
              to="/settings"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#582C83] hover:bg-purple-900 rounded-xl transition-colors shadow-xs"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Configure Category & Exam Subscriptions</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
