"use client";

import { API_BASE_URL } from "@/lib/api";
import React, { useState } from "react";
import { Check, Plus, Shield, UserCheck } from "lucide-react";
import { StaffUser } from "../layout/AdminTypes";
import { useToast } from "@/components/shared/ToastContext";

const API_BASE = API_BASE_URL;

const PERMISSION_KEYS = [
  { key: "overview", label: "Dashboard Overview" },
  { key: "activity", label: "Live Activity & Bookings" },
  { key: "cms", label: "Complete CMS Studio" },
  { key: "turf", label: "Turf -> Court 1 (7s Football) & Box Cricket" },
  { key: "pool", label: "Pool & Academy (6 Lanes & Telemetry)" },
  { key: "cowork", label: "Tech Co-Work (Desks & 4K Pods)" },
  { key: "banquet", label: "Banquet & Events" },
  { key: "cafe", label: "Cafe & Kitchen KDS" },
  { key: "passes", label: "Passes & Membership" },
  { key: "finance", label: "Finance & GST (View / Edit)" },
  { key: "staff", label: "Staff Access & RBAC" },
];

export default function StaffRbacPanel({
  staffList,
  onAddStaff,
  onImpersonate,
}: {
  staffList: StaffUser[];
  onAddStaff: (user: StaffUser) => void;
  onImpersonate: (user: StaffUser) => void;
}) {
  const { showToast } = useToast();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [staffCode, setStaffCode] = useState("PSC-STF-014");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffUser["role"]>("Turf Operator");
  const [perms, setPerms] = useState<Record<string, boolean>>({
    overview: true,
    activity: true,
    turf: true,
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const togglePerm = (key: string) => {
    setPerms((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const newUser: StaffUser = {
      id: Date.now(),
      staff_code: staffCode,
      full_name: fullName,
      username,
      role,
      status: "Active",
      permissions_json: perms,
    };
    onAddStaff(newUser);

    try {
      await fetch(`${API_BASE}/api/staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          staff_code: staffCode,
          full_name: fullName,
          username,
          password: password || "Porunai@123",
          role,
          status: "Active",
          permissions_json: perms,
        }),
      });
      setStatusMsg(`Created ${fullName} (${staffCode}) in PostgreSQL`);
      showToast(`Created staff account: ${fullName}`, "success");
    } catch {
      setStatusMsg(`Created ${fullName} locally (connect backend :4000 to persist)`);
      showToast(`Created ${fullName} locally`, "info");
    }

    setFullName("");
    setUsername("");
    setPassword("");
    setTimeout(() => setStatusMsg(null), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#F4F6F5]">
          Staff Access &amp; Role-Based Settings (RBAC)
        </h2>
        <p className="text-xs text-[#B5C7BF]">
          Create staff accounts with hashed credentials and granular
          facility-level permissions.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-300">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create Staff Form */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 rounded-3xl border border-white/15 bg-[#081116]/80 p-5 space-y-4"
        >
          <h3 className="text-sm font-bold text-[#F5C724] flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Create Staff Account
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="col-span-2 rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-xs text-white focus:border-[#F5C724] focus:outline-none"
            />
            <input
              required
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-xs text-white focus:border-[#F5C724] focus:outline-none"
            />
            <input
              required
              placeholder="Staff ID (PSC-STF-014)"
              value={staffCode}
              onChange={(e) => setStaffCode(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-xs text-white focus:border-[#F5C724] focus:outline-none"
            />
            <input
              type="password"
              required
              placeholder="Password (bcrypt/scrypt)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-xs text-white focus:border-[#F5C724] focus:outline-none"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as StaffUser["role"])}
              className="rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-xs text-white focus:border-[#F5C724] focus:outline-none"
            >
              <option>Super Admin</option>
              <option>Facility Manager</option>
              <option>Turf Operator</option>
              <option>Pool &amp; Academy Lead</option>
              <option>Cafe KDS Staff</option>
              <option>Accounts &amp; GST</option>
            </select>
          </div>

          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#B5C7BF]">
              Granular Facility Permissions
            </div>
            <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto pr-1">
              {PERMISSION_KEYS.map((p) => {
                const checked = Boolean(perms[p.key]);
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => togglePerm(p.key)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition cursor-pointer ${
                      checked
                        ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                        : "border-white/10 bg-[#0f1e26]/60 text-[#B5C7BF]"
                    }`}
                  >
                    <span>{p.label}</span>
                    {checked && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-[#F5C724] hover:bg-[#ffd644] py-2.5 text-xs font-bold text-[#081116] transition cursor-pointer"
          >
            Create Staff User
          </button>
        </form>

        {/* Staff Directory */}
        <div className="lg:col-span-7 space-y-3">
          {staffList.map((user) => (
            <div
              key={user.staff_code}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#081116]/80 p-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#17362A] text-[#F5C724]">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#F4F6F5]">
                    {user.full_name}{" "}
                    <span className="text-[11px] font-mono text-[#F5C724]">
                      ({user.staff_code})
                    </span>
                  </div>
                  <div className="text-xs text-[#B5C7BF]">
                    @{user.username} • {user.role}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  {user.status}
                </span>
                <button
                  type="button"
                  onClick={() => onImpersonate(user)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#F5C724]/35 bg-[#0f1e26] px-3 py-1 text-[11px] font-semibold text-[#F5C724] hover:bg-[#17362A] cursor-pointer"
                >
                  <UserCheck className="h-3 w-3" />
                  Preview Sidebar
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
