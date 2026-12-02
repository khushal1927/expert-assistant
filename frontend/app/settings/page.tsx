"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogOut, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch, ApiError } from "@/lib/api";
import type { TaskPriority, User, WorkspacePreferences } from "@/types/workspace";

export default function SettingsPage() {
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [prefs, setPrefs] = useState<WorkspacePreferences>({
        theme: "light",
        compact_mode: false,
        default_task_priority: "medium",
        daily_digest_enabled: true,
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [statusMsg, setStatusMsg] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        Promise.all([
            apiFetch<User>("/api/auth/me"),
            apiFetch<WorkspacePreferences>("/api/preferences"),
        ])
            .then(([me, loadedPrefs]) => {
                if (!cancelled) {
                    setUser(me);
                    setPrefs(loadedPrefs);
                    setError(null);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(
                        err instanceof ApiError && err.status === 401
                            ? "Please sign in at /auth to manage workspace settings."
                            : "Could not load preferences from backend."
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    async function handleSave(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        setStatusMsg(null);
        try {
            const updated = await apiFetch<WorkspacePreferences>("/api/preferences", {
                method: "PATCH",
                body: JSON.stringify(prefs),
            });
            setPrefs(updated);
            setStatusMsg("Preferences saved to MongoDB!");
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save preferences.");
        } finally {
            setSaving(false);
        }
    }

    async function handleLogout() {
        try {
            await apiFetch<{ success: boolean }>("/api/auth/logout", { method: "POST" });
            router.push("/auth");
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to sign out.");
        }
    }

    return (
        <div className="space-y-6 max-w-2xl">
            <div>
                <h1 className="text-2xl font-bold">Workspace Settings</h1>
                <p className="text-sm text-slate-600">Customize defaults and manage your session.</p>
            </div>

            {error ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex items-center justify-between">
                    <span>{error}</span>
                    <Link href="/auth" className="font-semibold underline">Sign in</Link>
                </div>
            ) : null}

            {user ? (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Signed-in Account</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center justify-between gap-4">
                        <div className="text-sm">
                            <p className="font-semibold">{user.full_name}</p>
                            <p className="text-slate-500">{user.email}</p>
                        </div>
                        <Button variant="outline" size="sm" onClick={handleLogout}>
                            <LogOut className="h-4 w-4 mr-1" /> Sign Out
                        </Button>
                    </CardContent>
                </Card>
            ) : null}

            {!loading && !error ? (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Preferences</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSave} className="space-y-4 text-sm">
                            <div className="flex items-center justify-between gap-4">
                                <label htmlFor="pref-theme" className="font-medium">Theme</label>
                                <select
                                    id="pref-theme"
                                    value={prefs.theme}
                                    onChange={(e) =>
                                        setPrefs((p) => ({
                                            ...p,
                                            theme: e.target.value as WorkspacePreferences["theme"],
                                        }))
                                    }
                                    className="h-9 rounded-md border bg-white px-3"
                                >
                                    <option value="light">Light</option>
                                    <option value="dark">Dark</option>
                                    <option value="system">System</option>
                                </select>
                            </div>

                            <div className="flex items-center justify-between gap-4">
                                <label htmlFor="pref-priority" className="font-medium">Default Task Priority</label>
                                <select
                                    id="pref-priority"
                                    value={prefs.default_task_priority}
                                    onChange={(e) =>
                                        setPrefs((p) => ({
                                            ...p,
                                            default_task_priority: e.target.value as TaskPriority,
                                        }))
                                    }
                                    className="h-9 rounded-md border bg-white px-3"
                                >
                                    <option value="low">Low</option>
                                    <option value="medium">Medium</option>
                                    <option value="high">High</option>
                                </select>
                            </div>

                            <label className="flex items-center justify-between gap-4 cursor-pointer">
                                <span className="font-medium">Compact List Mode</span>
                                <input
                                    type="checkbox"
                                    checked={prefs.compact_mode}
                                    onChange={(e) =>
                                        setPrefs((p) => ({ ...p, compact_mode: e.target.checked }))
                                    }
                                    className="h-4 w-4 accent-blue-600"
                                />
                            </label>

                            <label className="flex items-center justify-between gap-4 cursor-pointer">
                                <span className="font-medium">Daily Digest Summary</span>
                                <input
                                    type="checkbox"
                                    checked={prefs.daily_digest_enabled}
                                    onChange={(e) =>
                                        setPrefs((p) => ({ ...p, daily_digest_enabled: e.target.checked }))
                                    }
                                    className="h-4 w-4 accent-blue-600"
                                />
                            </label>

                            {statusMsg ? (
                                <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md p-2.5">
                                    {statusMsg}
                                </p>
                            ) : null}

                            <Button type="submit" disabled={saving}>
                                <Save className="h-4 w-4 mr-1" />
                                {saving ? "Saving..." : "Save Preferences"}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            ) : null}
        </div>
    );
}