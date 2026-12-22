import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Monitor,
  Moon,
  Save,
  Shield,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { authService } from '../../services/authService';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatDate } from '../../utils/formatters';

export default function ProfilePage() {
  const { user, updateProfile, logout } = useAuth();
  const { theme, setTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [prefs, setPrefs] = useState(
    user?.notificationPreferences || {
      emailAlerts: true,
      examReminders: true,
      assignmentDeadlines: true,
      doubtReplies: true,
      vivaUpdates: true,
    }
  );
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(
    searchParams.get('changePassword') === '1'
  );
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);

  useEffect(() => {
    if (searchParams.get('changePassword') === '1') {
      setPasswordModalOpen(true);
    }
  }, [searchParams]);

  const {
    register: registerPw,
    handleSubmit: handleSubmitPw,
    reset: resetPw,
    watch: watchPw,
    formState: { errors: pwErrors, isSubmitting: pwSubmitting },
  } = useForm();

  const newPwVal = watchPw('newPassword', '');

  const onChangePassword = async ({ currentPassword, newPassword }) => {
    try {
      await authService.changePassword({
        userId: user.id,
        currentPassword,
        newPassword,
      });
      toast.success('Password updated successfully!');
      resetPw();
      setPasswordModalOpen(false);
      if (searchParams.get('changePassword')) {
        setSearchParams({});
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: user?.name || '',
      mobile: user?.mobile || '',
      address: user?.address || '',
      guardianContact: user?.guardianContact || '',
    },
  });

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await updateProfile({ avatar: reader.result });
        toast.success('Profile photograph updated!');
      } catch (err) {
        toast.error(err.message);
      }
    };
    reader.readAsDataURL(file);
  };

  const onSaveProfile = async (values) => {
    try {
      await updateProfile({
        ...values,
        notificationPreferences: prefs,
      });
      toast.success('Profile & notification preferences saved.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">Profile & Account Settings</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage permitted contact details, notification preferences, and security
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              toggleTheme();
              toast.success(
                theme === 'dark' ? 'Switched to Default Mode' : 'Switched to Dark Mode'
              );
            }}
            className="btn-secondary text-xs"
          >
            {theme === 'dark' ? (
              <>
                <Monitor className="w-4 h-4 text-brand" />
                Default Mode
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-brand" />
                Dark Mode
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setPasswordModalOpen(true)}
            className="btn-secondary text-xs"
          >
            <KeyRound className="w-4 h-4 text-brand" />
            Change Password
          </button>
          <button
            type="button"
            onClick={() => setLogoutConfirm(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-medium text-xs hover:bg-rose-100 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Student Identity Card (Read-only ERP Fields) */}
        <section className="lms-card p-6 space-y-5 h-fit">
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <img
                src={user?.avatar}
                alt={user?.name}
                className="w-24 h-24 rounded-2xl object-cover border-2 border-ice shadow-sm"
              />
              <label
                title="Change profile photograph"
                className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-brand text-white flex items-center justify-center cursor-pointer shadow hover:bg-brand-hover transition-colors"
              >
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
            </div>

            <h2 className="font-bold text-lg text-navy mt-4">{user?.name}</h2>
            <p className="text-xs font-mono text-brand font-semibold">
              {user?.studentId}
            </p>
            <div className="mt-2">
              <Badge variant="purple">{user?.role}</Badge>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3 text-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="font-semibold text-navy flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-brand" />
                Institutional Records
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Lock className="w-3 h-3" /> Read-only
              </span>
            </div>

            <div className="p-3 rounded-xl bg-surface-bg space-y-2">
              <div>
                <span className="text-slate-400 block">Institutional Email</span>
                <span className="font-semibold text-navy">{user?.email}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Branch</span>
                <span className="font-semibold text-navy">{user?.branch}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Batch & Semester</span>
                <span className="font-semibold text-navy">
                  {user?.batch} • {user?.semester}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Editable Personal Info + Notification Preferences + Enrollment History */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSubmit(onSaveProfile)} className="lms-card p-6 space-y-5">
            <h2 className="text-base font-bold text-navy border-b border-slate-100 pb-3">
              Personal Information (Editable)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  {...register('name', { required: 'Name is required' })}
                />
                {errors.name && (
                  <p className="text-xs text-rose-600 mt-1">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  className="input-field"
                  {...register('mobile', { required: 'Mobile number is required' })}
                />
                {errors.mobile && (
                  <p className="text-xs text-rose-600 mt-1">{errors.mobile.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">
                  Residential Address
                </label>
                <input type="text" className="input-field" {...register('address')} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">
                  Guardian Emergency Contact
                </label>
                <input
                  type="text"
                  className="input-field"
                  {...register('guardianContact')}
                />
              </div>
            </div>

            <div className="pt-2">
              <h3 className="text-sm font-bold text-navy mb-3">
                Notification Preferences
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {[
                  { key: 'emailAlerts', label: 'Email Academic Alerts' },
                  { key: 'examReminders', label: 'Examination Schedule Reminders' },
                  { key: 'assignmentDeadlines', label: 'Assignment Deadline Alerts' },
                  { key: 'doubtReplies', label: 'Instructor Doubt Responses' },
                  { key: 'vivaUpdates', label: 'Viva Session Notifications' },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between p-3 rounded-xl bg-surface-bg border border-slate-200/70 cursor-pointer"
                  >
                    <span className="font-medium text-navy">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(prefs[item.key])}
                      onChange={(e) =>
                        setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))
                      }
                      className="rounded text-brand focus:ring-brand"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={isSubmitting} className="btn-primary">
                <Save className="w-4 h-4" />
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>

          {/* Theme Mode Settings: Default Mode & Dark Mode */}
          <section className="lms-card p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-navy">Theme Mode</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose between Default Mode and Dark Mode
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setTheme('default');
                  toast.success('Switched to Default Mode');
                }}
                aria-pressed={theme === 'default'}
                className={`p-4 rounded-2xl border-2 text-left transition-all flex items-start justify-between gap-3 ${
                  theme === 'default'
                    ? 'border-brand bg-ice-soft/45 shadow-sm'
                    : 'border-slate-200 hover:border-ice'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-ice-soft text-brand flex items-center justify-center shrink-0">
                    <Monitor className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-navy">Default Mode</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Standard Streamline Tech theme
                    </p>
                  </div>
                </div>
                {theme === 'default' && (
                  <CheckCircle2 className="w-5 h-5 text-brand shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTheme('dark');
                  toast.success('Switched to Dark Mode');
                }}
                aria-pressed={theme === 'dark'}
                className={`p-4 rounded-2xl border-2 text-left transition-all flex items-start justify-between gap-3 ${
                  theme === 'dark'
                    ? 'border-brand bg-ice-soft/45 shadow-sm'
                    : 'border-slate-200 hover:border-ice'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-navy text-ice flex items-center justify-center shrink-0">
                    <Moon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-navy">Dark Mode</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Deep navy dark interface
                    </p>
                  </div>
                </div>
                {theme === 'dark' && (
                  <CheckCircle2 className="w-5 h-5 text-brand shrink-0" />
                )}
              </button>
            </div>
          </section>

          {/* Course Enrollment History */}
          <section className="lms-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-navy">Course Enrollment History</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-bg text-slate-500 uppercase">
                  <tr>
                    <th className="px-6 py-3">Code</th>
                    <th className="px-6 py-3">Course Name</th>
                    <th className="px-6 py-3">Enrolled On</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {user?.enrollmentHistory?.map((item) => (
                    <tr key={item.courseCode}>
                      <td className="px-6 py-3.5 font-mono font-bold text-brand">
                        {item.courseCode}
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-navy">
                        {item.courseName}
                      </td>
                      <td className="px-6 py-3.5 text-slate-500">
                        {formatDate(item.enrolledOn)}
                      </td>
                      <td className="px-6 py-3.5">
                        <Badge variant={item.status === 'Completed' ? 'green' : 'blue'}>
                          {item.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      <ConfirmDialog
        isOpen={logoutConfirm}
        onClose={() => setLogoutConfirm(false)}
        onConfirm={() => {
          logout();
          setLogoutConfirm(false);
          toast.success('Signed out.');
          navigate('/dashboard');
        }}
        title="Sign Out"
        message="Are you sure you want to log out of your Student LMS account?"
        confirmText="Logout"
        variant="danger"
      />

      {/* Change Password Modal */}
      <Modal
        isOpen={passwordModalOpen}
        onClose={() => {
          setPasswordModalOpen(false);
          if (searchParams.get('changePassword')) setSearchParams({});
        }}
        title="Change Account Password"
        subtitle="Update your ERP student account password"
        size="sm"
      >
        <form onSubmit={handleSubmitPw(onChangePassword)} className="space-y-4" noValidate>
          <div>
            <label className="block text-xs font-semibold text-navy mb-1">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showCurrentPw ? 'text' : 'password'}
                className="input-field pr-10"
                {...registerPw('currentPassword', {
                  required: 'Current password is required',
                })}
              />
              <button
                type="button"
                onClick={() => setShowCurrentPw((p) => !p)}
                aria-label="Toggle current password"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy"
              >
                {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {pwErrors.currentPassword && (
              <p className="text-xs text-rose-600 mt-1">{pwErrors.currentPassword.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy mb-1">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNewPw ? 'text' : 'password'}
                className="input-field pr-10"
                {...registerPw('newPassword', {
                  required: 'New password is required',
                  minLength: { value: 8, message: 'Minimum 8 characters required' },
                })}
              />
              <button
                type="button"
                onClick={() => setShowNewPw((p) => !p)}
                aria-label="Toggle new password"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy"
              >
                {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {pwErrors.newPassword && (
              <p className="text-xs text-rose-600 mt-1">{pwErrors.newPassword.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              className="input-field"
              {...registerPw('confirmPassword', {
                required: 'Please confirm your new password',
                validate: (val) => val === newPwVal || 'Passwords do not match',
              })}
            />
            {pwErrors.confirmPassword && (
              <p className="text-xs text-rose-600 mt-1">{pwErrors.confirmPassword.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setPasswordModalOpen(false);
                if (searchParams.get('changePassword')) setSearchParams({});
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={pwSubmitting} className="btn-primary">
              {pwSubmitting ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
