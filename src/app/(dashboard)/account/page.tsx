"use client";

import { useState, useEffect } from "react";
import { User, Lock, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { updateMe, changePassword } from "../../../lib/api/users";
import { getPlans } from "../../../lib/api/plans";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Textarea } from "../../../components/ui/Textarea";
import { Select } from "../../../components/ui/Select";
import { Toggle } from "../../../components/ui/Toggle";
import { Card, CardHeader, CardTitle } from "../../../components/ui/Card";
import { validatePassword, validatePhone, validateRequired } from "../../../lib/utils";
import { BusinessCategory } from "../../../lib/types";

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

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Account Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your profile and security settings</p>
      </div>

      {/* Profile */}
      <Card padding="md">
        <CardHeader className="mb-4">
          <CardTitle className="flex items-center gap-2">
            <User size={16} /> Business Profile
          </CardTitle>
        </CardHeader>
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
          <div className="border-t border-gray-100 pt-4">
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
      </Card>

      {/* Account info (read-only) */}
      <Card padding="md">
        <CardHeader className="mb-3">
          <CardTitle>Account Info</CardTitle>
        </CardHeader>
        <div className="space-y-2">
          <div className="flex justify-between py-2 border-b border-gray-100">
            <span className="text-sm text-gray-500">Email</span>
            <span className="text-sm font-medium text-gray-900">{user?.email}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-gray-100">
            <span className="text-sm text-gray-500">Email verified</span>
            <span className={`text-sm font-medium ${user?.is_email_verified ? "text-green-600" : "text-red-600"}`}>
              {user?.is_email_verified ? "Yes" : "No"}
            </span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-sm text-gray-500">Member since</span>
            <span className="text-sm font-medium text-gray-900">
              {user?.created_at ? new Date(user.created_at).toLocaleDateString("en-NG", { year: "numeric", month: "long" }) : "—"}
            </span>
          </div>
        </div>
      </Card>

      {/* Change password */}
      <Card padding="md">
        <CardHeader className="mb-4">
          <CardTitle className="flex items-center gap-2">
            <Lock size={16} /> Change Password
          </CardTitle>
        </CardHeader>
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
      </Card>
    </div>
  );
}
