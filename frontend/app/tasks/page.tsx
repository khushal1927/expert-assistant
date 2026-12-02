"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { apiFetch, ApiError } from "@/lib/api";
import type { Task, TaskPriority } from "@/types/workspace";

export default function TasksPage() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [title, setTitle] = useState("");
    const [priority, setPriority] = useState<TaskPriority>("medium");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        let cancelled = false;
        apiFetch<Task[]>("/api/tasks")
            .then((data) => {
                if (!cancelled) {
                    setTasks(data);
                    setError(null);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(
                        err instanceof ApiError && err.status === 401
                            ? "Please sign in at /auth to manage your tasks."
                            : "Could not load tasks from backend."
                    );
                }
            });
        return () => {
            cancelled = true;
        };
    }, []);

    async function handleCreate(e: React.FormEvent) {
        e.preventDefault();
        if (!title.trim()) return;
        setSubmitting(true);
        try {
            const created = await apiFetch<Task>("/api/tasks", {
                method: "POST",
                body: JSON.stringify({ title: title.trim(), priority, status: "todo" }),
            });
            setTasks((prev) => [created, ...prev]);
            setTitle("");
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create task.");
        } finally {
            setSubmitting(false);
        }
    }

    async function toggleDone(task: Task) {
        const nextStatus = task.status === "done" ? "todo" : "done";
        try {
            const updated = await apiFetch<Task>(`/api/tasks/${task.id}`, {
                method: "PATCH",
                body: JSON.stringify({ status: nextStatus }),
            });
            setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update task.");
        }
    }

    async function deleteTask(id: string) {
        try {
            await apiFetch<void>(`/api/tasks/${id}`, { method: "DELETE" });
            setTasks((prev) => prev.filter((t) => t.id !== id));
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete task.");
        }
    }

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold">Tasks</h1>
            {error && (
                <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200 flex items-center justify-between">
                    <span>{error}</span>
                    <Link href="/auth" className="font-semibold underline">Sign in</Link>
                </div>
            )}

            <Card>
                <CardHeader><CardTitle className="text-base">Add a Task</CardTitle></CardHeader>
                <CardContent>
                    <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-3">
                        <Input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g. Finish FastAPI Pydantic schemas"
                            required
                        />
                        <select
                            value={priority}
                            onChange={(e) => setPriority(e.target.value as TaskPriority)}
                            className="h-9 rounded-md border px-3 text-sm bg-white"
                        >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                        </select>
                        <Button type="submit" disabled={submitting}>
                            {submitting ? "Saving..." : "Add Task"}
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <div className="space-y-2">
                {tasks.map((task) => (
                    <Card key={task.id}>
                        <CardContent className="p-4 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <input
                                    type="checkbox"
                                    checked={task.status === "done"}
                                    onChange={() => toggleDone(task)}
                                    className="h-4 w-4"
                                />
                                <span className={task.status === "done" ? "line-through text-slate-400" : "font-medium"}>
                                    {task.title}
                                </span>
                                <Badge variant="secondary">{task.priority}</Badge>
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => deleteTask(task.id)}>
                                <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}