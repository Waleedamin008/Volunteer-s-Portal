import React, { useState } from 'react';
import { Lock, UserCheck, CheckCircle2, AlertCircle, GraduationCap } from 'lucide-react';
import { Header } from '../../components/layout/Header';
import { useAuth } from '../../context/AuthContext';
import { StorageService } from '../../lib/storage';

export const InterneeProfilePage: React.FC = () => {
  const { user, interneeProfile, activeBatch } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');

    if (!user) return;
    if (newPassword.trim().length < 6) {
      setErr('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErr('Passwords do not match.');
      return;
    }

    StorageService.setUserPassword(user.email, newPassword.trim());
    setNewPassword('');
    setConfirmPassword('');
    setMsg('Password updated successfully and synced to your account.');
  };

  return (
    <div className="space-y-6">
      <Header
        title="My Internship Profile & Security"
        subtitle="View your cohort enrollment details and update your portal password"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
            <div className="w-11 h-11 rounded-full bg-brand-warmIvory border border-brand-gold/40 flex items-center justify-center text-brand-navy font-bold">
              {user?.full_name?.[0] || 'I'}
            </div>
            <div>
              <h3 className="text-base font-bold text-brand-navy">{user?.full_name}</h3>
              <p className="text-xs text-brand-mutedGray">{user?.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-gray-50">
              <span className="text-[10px] uppercase text-brand-mutedGray block">Cohort Batch</span>
              <span className="font-bold text-brand-navy flex items-center gap-1 mt-0.5">
                <GraduationCap className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                <span>{activeBatch?.name || '—'}</span>
              </span>
            </div>
            <div className="p-3 rounded-xl bg-gray-50">
              <span className="text-[10px] uppercase text-brand-mutedGray block">Assigned Track</span>
              <span className="font-bold text-brand-navy block mt-0.5">
                {interneeProfile?.track || '—'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-gray-50">
              <span className="text-[10px] uppercase text-brand-mutedGray block">Institution</span>
              <span className="font-medium text-brand-navy block mt-0.5">
                {interneeProfile?.university || 'Not recorded'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-gray-50">
              <span className="text-[10px] uppercase text-brand-mutedGray block">
                Certificate ID
              </span>
              <span className="font-mono font-bold text-brand-navy block mt-0.5">
                {interneeProfile?.certificate_code || '—'}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
            <UserCheck className="w-4 h-4 text-brand-gold" />
            <h3 className="text-base font-bold text-brand-navy">Update Account Password</h3>
          </div>

          {msg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{msg}</span>
            </div>
          )}
          {err && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="space-y-3.5">
            <div>
              <label className="text-xs font-semibold text-brand-navy block mb-1">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-brand-mutedGray absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-brand-navy block mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-brand-mutedGray absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-300 focus:ring-2 focus:ring-brand-gold focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 bg-brand-navy hover:bg-brand-darkNavy text-white text-xs font-bold rounded-xl shadow-sm cursor-pointer"
            >
              Update Password
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
