"use client";

import { useState, useEffect } from "react";
import { User, Lock, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { updateMe, changePassword } from "../../../lib/api/users";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Textarea } from "../../../components/ui/Textarea";
import { Toggle } from "../../../components/ui/Toggle";
import { validatePassword, validatePhone, validateRequired } from "../../../lib/utils";

export default function AccountPage() {
  const { user, setUser } = useAuth();
  const { success, error: toastError } = useNotification();

  // Profile form
  const [profile, setProfile] = useState({
    display_name: user?.display_name ?? "",
    phone: user?.phone ?? "",
    business_name: user?.business_name ?? "",
    business_bio: user?.business_bio ?? "",
    business_location: user?.business_location ?? "",
  });
  const [alwaysOpen, setAlwaysOpen] = useState(user?.business_hours?.always_open ?? false);
  const [openTime, setOpenTime] = useState(user?.business_hours?.open_time ?? "09:00");
  const [closeTime, setCloseTime] = useState(user?.business_hours?.close_time ?? "18:00");
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [pw, setPw] = useState({ current: "", newPw: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  // Sync user data when it loads
  useEffect(() => {
    if (user) {
      setProfile({
        display_name: user.display_name ?? "",
        phone: user.phone ?? "",
        business_name: user.business_name ?? "",
        business_bio: user.business_bio ?? "",
        business_location: user.business_location ?? "",
      });
      setAlwaysOpen(user.business_hours?.always_open ?? false);
      setOpenTime(user.business_hours?.open_time ?? "09:00");
      setCloseTime(user.business_hours?.close_time ?? "18:00");
    }
  }, [user]);

  function validateProfile() {
    const e: Record<string, string> = {};
    if (profile.phone) {
      const pe = validatePhone(profile.phone);
      if (pe) e.phone = pe;
    }
    setProfileErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSaveProfile(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validateProfile()) return;
    setSavingProfile(true);
    try {
      const updated = await updateMe({
        ...profile,
        business_hours: alwaysOpen
          ? { always_open: true }
          : { always_open: false, open_time: openTime, close_time: closeTime },
      });
      setUser(updated);
      success("Profile saved");
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSavingProfile(false);
    }
  }

  function validatePw() {
    const e: Record<string, string> = {};
    const cr = validateRequired(pw.current, "Current password");
    if (cr) e.current = cr;
    const nm = validatePassword(pw.newPw);
    if (nm) e.newPw = nm;
    if (pw.newPw !== pw.confirm) e.confirm = "Passwords do not match";
    setPwErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleChangePw(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validatePw()) return;
    setSavingPw(true);
    try {
      await changePassword(pw.current, pw.newPw);
      success("Password changed. Please sign in again.");
      setPw({ current: "", newPw: "", confirm: "" });
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setSavingPw(false);
    }
  }

  const displayName = user?.display_name || user?.business_name || user?.email || "U";
  const avatarInitial = displayName.charAt(0).toUpperCase();
  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("en-NG", { year: "numeric", month: "long" })
    : "—";

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* User avatar hero card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          {/* Avatar + identity */}
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0 w-16 h-16 rounded-full bg-gradient-to-br from-brand-900 to-brand-700 flex items-center justify-center shadow-md">
              <span className="text-2xl font-bold text-white">{avatarInitial}</span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900 leading-tight">
                {user?.display_name || user?.business_name || "—"}
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">{user?.email}</p>
              <p className="text-xs text-gray-400 mt-0.5">Joined {memberSince}</p>
            </div>
          </div>

          {/* Account status badge */}
          <div className="flex-shrink-0">
            {user?.is_email_verified ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-50 border border-green-100 text-xs font-semibold text-green-700">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-50 border border-red-100 text-xs font-semibold text-red-700">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                Unverified
              </span>
            )}
          </div>
        </div>

        {/* Stat chips row */}
        <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-gray-50 border border-gray-100 px-4 py-2">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Email Verified</span>
            <span className={`text-xs font-bold ${user?.is_email_verified ? "text-green-600" : "text-red-600"}`}>
              {user?.is_email_verified ? "Yes" : "No"}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-gray-50 border border-gray-100 px-4 py-2">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Member Since</span>
            <span className="text-xs font-bold text-gray-700">{memberSince}</span>
          </div>
        </div>
      </div>

      {/* Business Profile card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-fade-in">
        {/* Card header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-900 to-brand-700 text-white shadow-sm flex-shrink-0">
            <User size={16} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Business Profile</h3>
            <p className="text-xs text-gray-400 mt-0.5">Update your business details</p>
          </div>
        </div>

        <div className="px-6 py-5">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Display name"
                value={profile.display_name}
                onChange={(e) => setProfile((f) => ({ ...f, display_name: e.target.value }))}
                placeholder="Your name"
              />
              <Input
                label="Phone number"
                value={profile.phone}
                onChange={(e) => setProfile((f) => ({ ...f, phone: e.target.value }))}
                error={profileErrors.phone}
                placeholder="+2348012345678"
              />
            </div>
            <Input
              label="Business name"
              value={profile.business_name}
              onChange={(e) => setProfile((f) => ({ ...f, business_name: e.target.value }))}
              placeholder="Your business name"
            />
            <Textarea
              label="Business bio"
              value={profile.business_bio}
              onChange={(e) => setProfile((f) => ({ ...f, business_bio: e.target.value }))}
              placeholder="Briefly describe your business"
              rows={2}
            />
            <Input
              label="Business location"
              value={profile.business_location}
              onChange={(e) => setProfile((f) => ({ ...f, business_location: e.target.value }))}
              placeholder="e.g. 123 Market Street, Lagos"
            />

            {/* Business hours */}
            <div className="bg-gray-50/80 rounded-xl p-4">
              <p className="text-sm font-medium text-gray-700 mb-3">Business Hours</p>
              <Toggle
                label="Always open (24/7)"
                checked={alwaysOpen}
                onChange={setAlwaysOpen}
                className="mb-3"
              />
              {!alwaysOpen && (
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Open time"
                    type="time"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                  />
                  <Input
                    label="Close time"
                    type="time"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="pt-1">
              <Button type="submit" variant="primary" loading={savingProfile}>Save profile</Button>
            </div>
          </form>
        </div>
      </div>

      {/* Change password card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-fade-in">
        {/* Card header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-red-500 text-white shadow-sm flex-shrink-0">
            <Lock size={16} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Change Password</h3>
            <p className="text-xs text-gray-400 mt-0.5">Keep your account secure</p>
          </div>
        </div>

        <div className="px-6 py-5">
          <form onSubmit={handleChangePw} className="space-y-4">
            <Input
              label="Current password"
              type={showPw ? "text" : "password"}
              value={pw.current}
              onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))}
              error={pwErrors.current}
              required
            />
            <Input
              label="New password"
              type={showPw ? "text" : "password"}
              value={pw.newPw}
              onChange={(e) => setPw((p) => ({ ...p, newPw: e.target.value }))}
              error={pwErrors.newPw}
              required
            />
            <Input
              label="Confirm new password"
              type={showPw ? "text" : "password"}
              value={pw.confirm}
              onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
              error={pwErrors.confirm}
              iconRight={
                <button type="button" onClick={() => setShowPw((s) => !s)} tabIndex={-1}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
              required
            />
            <Button type="submit" variant="primary" loading={savingPw}>Update password</Button>
          </form>
        </div>
      </div>
    </div>
  );
}
