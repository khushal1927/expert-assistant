"use client";

import { useEffect, useState } from "react";
import { Paperclip, Send, Bot, User as UserIcon, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import type { UploadedDocument } from "@/types/workspace";

interface ChatMessage {
    id: string;
    role: "user" | "assistant";
    content: string;
}

export default function ChatPage() {
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: "welcome",
            role: "assistant",
            content:
                "Workspace ready! Upload your study PDFs or notes on the left. Tomorrow (Day 2), the AI Team will connect Gemini, RAG embeddings, and tool calling directly to this chat interface.",
        },
    ]);
    const [input, setInput] = useState("");
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [docs, setDocs] = useState<UploadedDocument[]>([]);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        apiFetch<UploadedDocument[]>("/api/documents")
            .then(setDocs)
            .catch(() => { });
    }, []);

    async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        setError(null);
        try {
            const formData = new FormData();
            formData.append("file", file);
            const uploaded = await apiFetch<UploadedDocument>("/api/documents/upload", {
                method: "POST",
                body: formData,
            });
            setDocs((prev) => [uploaded, ...prev]);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Upload failed.");
        } finally {
            setUploading(false);
            e.target.value = "";
        }
    }

    async function handleSend(e: React.FormEvent) {
        e.preventDefault();
        if (!input.trim() || sending) return;
        const text = input.trim();
        setInput("");
        setError(null);
        setSending(true);
        setMessages((prev) => [...prev, { id: Date.now().toString(), role: "user", content: text }]);

        // Day 1 integration placeholder — replaced by POST /api/chat (RAG + Agent) on Day 2
        setTimeout(() => {
            setMessages((prev) => [
                ...prev,
                {
                    id: `ai-${Date.now()}`,
                    role: "assistant",
                    content: `[Day 1 UI Ready] Received your prompt ("${text}"). Day 2 will ground this answer across your ${docs.length} uploaded document(s) and workspace tasks.`,
                },
            ]);
            setSending(false);
        }, 350);
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-9rem)]">
            <Card className="p-4 flex flex-col gap-3 overflow-y-auto">
                <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-sm">Knowledge Files</h2>
                    <label className="cursor-pointer text-xs font-medium text-blue-600 hover:underline flex items-center gap-1">
                        <Paperclip className="h-3.5 w-3.5" />
                        {uploading ? "Uploading..." : "Attach"}
                        <input type="file" accept=".pdf,.txt,.md" onChange={handleFileUpload} className="hidden" />
                    </label>
                </div>
                {docs.length === 0 ? (
                    <p className="text-xs text-slate-500">No documents uploaded yet.</p>
                ) : (
                    <ul className="space-y-2 text-xs">
                        {docs.map((d) => (
                            <li key={d.id} className="p-2 rounded border bg-slate-50 truncate" title={d.filename}>
                                {d.filename}
                            </li>
                        ))}
                    </ul>
                )}
            </Card>

            <Card className="lg:col-span-3 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map((m) => (
                        <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}>
                            <div className={`flex gap-2.5 max-w-[80%] rounded-xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-800"
                                }`}>
                                {m.role === "assistant" ? <Bot className="h-4 w-4 mt-0.5 shrink-0" /> : <UserIcon className="h-4 w-4 mt-0.5 shrink-0" />}
                                <span>{m.content}</span>
                            </div>
                        </div>
                    ))}
                    {sending && (
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Waiting for response...
                        </div>
                    )}
                </div>
                {error && <p className="px-4 py-2 text-xs text-red-600 bg-red-50 border-t">{error}</p>}
                <form onSubmit={handleSend} className="p-3 border-t flex gap-2">
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask Expert Assistant anything..."
                    />
                    <Button type="submit" disabled={sending || !input.trim()}>
                        <Send className="h-4 w-4" />
                    </Button>
                </form>
            </Card>
        </div>
    );
}