'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/components/providers/auth-provider';
import { 
  getAllMessages, 
  getAllUserTurns, 
  getAdminStats, 
  deleteMessage, 
  resetAllUserTurns,
  caesarDecrypt,
  exportToCSV,
  Message,
  UserTurns,
  AdminStats
} from '@/lib/admin-firestore';

export default function AdminDashboard() {
  const { user, loading, isAdmin, signInWithGoogle, signOut } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [userTurns, setUserTurns] = useState<UserTurns[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [selectedTab, setSelectedTab] = useState<'overview' | 'messages' | 'users'>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);

  useEffect(() => {
    if (isAdmin) {
      loadData();
    }
  }, [isAdmin]);

  const loadData = async () => {
    setLoadingData(true);
    try {
      const [messagesData, userTurnsData, statsData] = await Promise.all([
        getAllMessages(100),
        getAllUserTurns(),
        getAdminStats()
      ]);
      setMessages(messagesData);
      setUserTurns(userTurnsData);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoadingData(false);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (confirm('Are you sure you want to delete this message?')) {
      try {
        await deleteMessage(messageId);
        setMessages(messages.filter(m => m.id !== messageId));
        loadData(); // Refresh stats
      } catch (error) {
        console.error('Error deleting message:', error);
        alert('Error deleting message');
      }
    }
  };

  const handleResetUserTurns = async () => {
    if (confirm('Are you sure you want to reset all user turns? This will allow all users to retrieve messages again today.')) {
      try {
        await resetAllUserTurns();
        setUserTurns([]);
        loadData(); // Refresh data
        alert('User turns reset successfully');
      } catch (error) {
        console.error('Error resetting user turns:', error);
        alert('Error resetting user turns');
      }
    }
  };

  const exportMessages = () => {
    const exportData = messages.map(m => ({
      id: m.id,
      submissionId: m.submissionId,
      originalText: m.originalText,
      encryptedText: m.encryptedText,
      timestamp: m.timestamp.toDate(),
      claimed: m.claimed,
      claimedBy: m.claimedBy || '',
      claimedAt: m.claimedAt?.toDate() || ''
    }));
    exportToCSV(exportData, 'messages');
  };

  const exportUserTurns = () => {
    exportToCSV(userTurns, 'user-turns');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white/10 backdrop-blur-lg rounded-2xl p-8 text-center border border-white/20">
          <div className="mb-6">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.031 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Admin Access Required</h1>
            <p className="text-blue-200 mb-6">Sign in with your admin Google account</p>
          </div>

          <button
            onClick={signInWithGoogle}
            className="w-full bg-white hover:bg-gray-100 text-gray-900 font-medium py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-900 via-orange-900 to-yellow-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white/10 backdrop-blur-lg rounded-2xl p-8 text-center border border-white/20">
          <div className="mb-6">
            <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
            <p className="text-orange-200 mb-4">You don't have admin permissions.</p>
            <p className="text-orange-300 text-sm mb-6">Signed in as: {user.email}</p>
          </div>

          <button
            onClick={signOut}
            className="w-full bg-white hover:bg-gray-100 text-gray-900 font-medium py-3 px-6 rounded-lg transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-indigo-900">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-white">Secret Messages Admin</h1>
              <p className="text-blue-200 text-sm">Signed in as: {user.email}</p>
            </div>
            <div className="flex gap-4">
              <button
                onClick={loadData}
                disabled={loadingData}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {loadingData ? 'Refreshing...' : 'Refresh'}
              </button>
              <button
                onClick={signOut}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex space-x-4 mb-6">
          {[
            { id: 'overview', label: 'Overview', icon: '📊' },
            { id: 'messages', label: 'Messages', icon: '📝' },
            { id: 'users', label: 'User Turns', icon: '👥' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white/10 text-blue-200 hover:bg-white/20'
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {selectedTab === 'overview' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 border border-white/20">
                <h3 className="text-lg font-semibold text-white mb-2">📝 Total Messages</h3>
                <p className="text-3xl font-bold text-blue-300">{stats.totalMessages}</p>
                <p className="text-sm text-blue-200 mt-1">
                  {stats.claimedMessages} claimed, {stats.unclaimedMessages} available
                </p>
              </div>
              
              <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 border border-white/20">
                <h3 className="text-lg font-semibold text-white mb-2">👥 Active Users</h3>
                <p className="text-3xl font-bold text-green-300">{stats.totalUsers}</p>
                <p className="text-sm text-green-200 mt-1">Unique participants</p>
              </div>
              
              <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 border border-white/20">
                <h3 className="text-lg font-semibold text-white mb-2">📅 Today's Activity</h3>
                <p className="text-lg font-bold text-yellow-300">
                  {stats.messagesSubmittedToday} submitted
                </p>
                <p className="text-lg font-bold text-orange-300">
                  {stats.messagesClaimedToday} claimed
                </p>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 border border-white/20">
              <h3 className="text-lg font-semibold text-white mb-4">🛠️ Admin Actions</h3>
              <div className="flex flex-wrap gap-4">
                <button
                  onClick={exportMessages}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  📊 Export Messages CSV
                </button>
                <button
                  onClick={exportUserTurns}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  📊 Export User Turns CSV
                </button>
                <button
                  onClick={handleResetUserTurns}
                  className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  🔄 Reset All User Turns
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Messages Tab */}
        {selectedTab === 'messages' && (
          <div className="space-y-6">
            <div className="bg-white/10 backdrop-blur-lg rounded-lg border border-white/20 overflow-hidden">
              <div className="p-6 border-b border-white/20">
                <h3 className="text-lg font-semibold text-white">All Messages ({messages.length})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-blue-300 uppercase tracking-wider">Submission ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-blue-300 uppercase tracking-wider">Content Preview</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-blue-300 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-blue-300 uppercase tracking-wider">Submitted</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-blue-300 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {messages.map((message) => (
                      <tr key={message.id} className="hover:bg-white/5">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-mono text-white">{message.submissionId}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-white max-w-xs truncate">
                            {message.originalText.substring(0, 50)}...
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {message.claimed ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Claimed
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                              Available
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-200">
                          {message.timestamp.toDate().toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                          <button
                            onClick={() => setSelectedMessage(message)}
                            className="text-blue-400 hover:text-blue-300 font-medium"
                          >
                            View
                          </button>
                          <button
                            onClick={() => handleDeleteMessage(message.id!)}
                            className="text-red-400 hover:text-red-300 font-medium"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {selectedTab === 'users' && (
          <div className="space-y-6">
            <div className="bg-white/10 backdrop-blur-lg rounded-lg border border-white/20 overflow-hidden">
              <div className="p-6 border-b border-white/20">
                <h3 className="text-lg font-semibold text-white">User Turns ({userTurns.length})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-blue-300 uppercase tracking-wider">User ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-blue-300 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-blue-300 uppercase tracking-wider">Turns Used</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-blue-300 uppercase tracking-wider">Max Turns</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {userTurns.map((turn, index) => (
                      <tr key={turn.id || index} className="hover:bg-white/5">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-mono text-white">{turn.userId.substring(0, 8)}...</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-200">
                          {turn.date}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                          {turn.turnsUsed}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                          {turn.maxTurns}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Message Detail Modal */}
      {selectedMessage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-700">
              <div className="flex justify-between items-start">
                <h3 className="text-xl font-semibold text-white">Message Details</h3>
                <button
                  onClick={() => setSelectedMessage(null)}
                  className="text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-blue-300 mb-1">Submission ID</label>
                <div className="bg-gray-800 rounded p-3 font-mono text-white">
                  {selectedMessage.submissionId}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-blue-300 mb-1">Original Text</label>
                <div className="bg-gray-800 rounded p-3 text-white whitespace-pre-wrap">
                  {selectedMessage.originalText}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-blue-300 mb-1">Encrypted Text</label>
                <div className="bg-gray-800 rounded p-3 font-mono text-gray-300 text-sm">
                  {selectedMessage.encryptedText}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-blue-300 mb-1">Submitted</label>
                  <div className="text-white">
                    {selectedMessage.timestamp.toDate().toLocaleString()}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-300 mb-1">Status</label>
                  <div className="text-white">
                    {selectedMessage.claimed ? (
                      <span className="text-green-400">
                        Claimed {selectedMessage.claimedAt?.toDate().toLocaleString()}
                      </span>
                    ) : (
                      <span className="text-yellow-400">Available</span>
                    )}
                  </div>
                </div>
              </div>
              {selectedMessage.claimedBy && (
                <div>
                  <label className="block text-sm font-medium text-blue-300 mb-1">Claimed By</label>
                  <div className="text-white font-mono text-sm">
                    {selectedMessage.claimedBy}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
