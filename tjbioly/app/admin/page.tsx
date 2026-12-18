"use client";
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import UsersTab from "@/app/components/admin/UsersTab";
import AttendanceTab from "@/app/components/admin/AttendanceTab";
import ContestsTab from "@/app/components/admin/ContestsTab";
import POTWTab from "@/app/components/admin/POTWTab";
import SettingsTab from "@/app/components/admin/SettingsTab";
import AnnouncementsTab from "@/app/components/admin/AnnouncementsTab";
import { UserType, AttendanceBlockType } from "@/app/components/admin/types";

const TABS = ["users", "attendance", "contests", "potw", "announcements", "settings"] as const;
type Tab = (typeof TABS)[number];

export default function AdminPage() {
  const { user, authenticated, loading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<UserType[]>([]);
  const [usersError, setUsersError] = useState("");
  const [blocks, setBlocks] = useState<AttendanceBlockType[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("users");

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    const saved = requested || sessionStorage.getItem("admin-tab");
    if (saved && TABS.includes(saved as Tab)) queueMicrotask(() => setActiveTab(saved as Tab));
  }, []);

  const isStaff = !!user && (user.roles.includes("officer") || user.roles.includes("sponsor"));
  const isOfficer = !!user && user.roles.includes("officer");

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (res.ok) { setUsers(data.users); setUsersError(""); }
      else setUsersError(data.error || "Failed to load users");
    } catch {
      setUsersError("Failed to load users");
    }
  }, []);

  const fetchBlocks = useCallback(async () => {
    try {
      const res = await fetch("/api/attendance/blocks");
      if (res.ok) setBlocks((await res.json()).blocks);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!loading) {
      if (!authenticated || !isStaff) {
        router.push("/");
      } else {
        queueMicrotask(() => { void fetchUsers(); void fetchBlocks(); });
      }
    }
  }, [loading, authenticated, isStaff, router, fetchUsers, fetchBlocks]);

  const handleRoleToggle = async (userId: number, role: string, currentRoles: string[]) => {
    const newRoles = currentRoles.includes(role)
      ? currentRoles.filter((r) => r !== role)
      : [...currentRoles, role];
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, roles: newRoles } : u)));
    try {
      await fetch("/api/admin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: userId, roles: newRoles }),
      });
    } catch {
      fetchUsers();
    }
  };

  const handleCreateBlock = async (type: string, date: string, code: string) => {
    const res = await fetch("/api/attendance/blocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blockType: type, date, code }),
    });
    if (!res.ok) throw new Error("Failed");
    fetchBlocks();
  };

  const handleDeleteBlock = async (id: number) => {
    await fetch(`/api/attendance/blocks?id=${id}`, { method: "DELETE" });
    fetchBlocks();
  };

  const handleExportCSV = (id?: number) => {
    window.open(id ? `/api/attendance/export?blockId=${id}` : "/api/attendance/export", "_blank");
  };

  if (loading || !isStaff) {
    return <div className="pt-28 text-center text-neutral-500">Loading…</div>;
  }

  return (
    <div className="min-h-screen pt-24 pb-24 px-4 sm:px-8 bg-white">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Admin</h1>

        <div className="flex flex-wrap gap-2 mt-8 mb-8">
          {TABS.filter(tab => (tab !== "announcements" && tab !== "settings") || isOfficer).map((tab) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); sessionStorage.setItem("admin-tab", tab); }}
              className={`px-4 py-2 text-sm border capitalize ${
                activeTab === tab
                  ? "border-sage bg-sage text-neutral-900 font-semibold"
                  : "border-neutral-300 text-neutral-500"
              }`}
            >
              {tab === "potw" ? "POTW" : tab}
            </button>
          ))}
        </div>

        {activeTab === "users" && <>
          {usersError && <p className="mb-4 text-sm text-red-600">{usersError}</p>}
          <UsersTab users={users} onRoleToggle={handleRoleToggle} />
        </>}
        {activeTab === "attendance" && (
          <AttendanceTab
            blocks={blocks}
            onCreateBlock={handleCreateBlock}
            onDeleteBlock={handleDeleteBlock}
            onExportCSV={handleExportCSV}
          />
        )}
        {activeTab === "contests" && <ContestsTab />}
        {activeTab === "potw" && <POTWTab />}
        {activeTab === "announcements" && isOfficer && <AnnouncementsTab />}
        {activeTab === "settings" && isOfficer && <SettingsTab />}
      </div>
    </div>
  );
}
