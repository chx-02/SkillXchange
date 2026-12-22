export const API = "http://localhost:5000";

function parseBody(text: string) {
    if (!text) return {};
    try {
        return JSON.parse(text);
    } catch {
        if (text.trim().startsWith("<")) {
            return { message: "The server returned an unexpected response. Restart the backend and try again." };
        }
        return { message: text };
    }
}

function readAuthHeaders(auth: boolean): Record<string, string> {
    const headers: Record<string, string> = {
        "Content-Type": "application/json"
    };
    if (auth) {
        headers.Authorization = `Bearer ${localStorage.getItem("token") || ""}`;
    }
    return headers;
}

export function clearAuth(reload = false) {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    localStorage.removeItem("userRole");
    if (reload) window.location.reload();
}

async function request(path: string, init: RequestInit) {
    try {
        const response = await fetch(`${API}${path}`, init);
        const data = parseBody(await response.text());
        if (response.status === 401 && localStorage.getItem("token")) {
            clearAuth(true);
        }
        return { ok: response.ok, data, status: response.status };
    } catch {
        return {
            ok: false,
            status: 0,
            data: {
                message: "Cannot reach the server. Start the backend on port 5000."
            }
        };
    }
}

export async function apiGet(path: string, auth = false) {
    return request(path, { headers: auth ? readAuthHeaders(true) : {} });
}

export function toIso(value: string) {
    if (!value) return value;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

export async function apiSend(
    path: string,
    method: string,
    body?: unknown,
    auth = true
) {
    return request(path, {
        method,
        headers: readAuthHeaders(auth),
        body: body === undefined ? undefined : JSON.stringify(body)
    });
}

export function idOf(value: unknown): string {
    if (!value) return "";
    if (typeof value === "string") return value;
    if (typeof value === "object" && "_id" in value) {
        return String((value as { _id: string })._id);
    }
    return String(value);
}

export function currentUserId() {
    return localStorage.getItem("userId") || "";
}

export function currentUserName() {
    return localStorage.getItem("userName") || "You";
}

export function saveAuth(
    token: string,
    user?: { id?: string; _id?: string; name?: string; role?: string }
) {
    localStorage.setItem("token", token);
    if (user?.id || user?._id) {
        localStorage.setItem("userId", String(user.id || user._id));
    }
    if (user?.name) localStorage.setItem("userName", user.name);
    if (user?.role) localStorage.setItem("userRole", user.role);
}

export function goTo(page: string) {
    window.dispatchEvent(new CustomEvent("sx-navigate", { detail: page }));
}

export function refreshUnread() {
    window.dispatchEvent(new Event("sx-unread"));
}

export function downloadCalendar(title: string, scheduledAt: string, url?: string) {
    const start = new Date(scheduledAt);
    if (Number.isNaN(start.getTime())) return;
    const stamp = start.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const ics = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "BEGIN:VEVENT",
        `SUMMARY:SkillXchange ${title}`,
        `DTSTART:${stamp}`,
        url ? `URL:${url}` : "",
        "END:VEVENT",
        "END:VCALENDAR"
    ]
        .filter(Boolean)
        .join("\n");
    const blob = new Blob([ics], { type: "text/calendar" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = "skillxchange-session.ics";
    link.click();
    URL.revokeObjectURL(href);
}
