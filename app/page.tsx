"use client";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  ClipboardList,
  Clock3,
  FileText,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
  X,
  XCircle,
  Menu,
  Inbox,
} from "lucide-react";
import {
  actionsFor,
  statuses,
  type RequestRecord,
  type Role,
  type Status,
  type User,
} from "@/lib/workflow";

const icons = {
  Draft: FileText,
  Submitted: Clock3,
  Approved: CheckCircle2,
  Rejected: XCircle,
  Cancelled: CircleDashed,
};
const actionLabel: Record<Status, string> = {
  Draft: "Draft",
  Submitted: "Submit for review",
  Approved: "Approve request",
  Rejected: "Reject request",
  Cancelled: "Cancel request",
};
const statusStyle = (status: Status) => status.toLowerCase();
const dateLabel = (value: string) =>
  new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      data.error?.details
        ?.map(
          (d: { field: string; message: string }) => `${d.field}: ${d.message}`,
        )
        .join(" · ") ||
        data.error?.message ||
        "Something went wrong.",
    );
  return data;
}
function Badge({ status }: { status: Status }) {
  return (
    <span className={`badge ${statusStyle(status)}`}>
      <span className="dot" />
      {status}
    </span>
  );
}
export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [requests, setRequests] = useState<RequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<Status | "All">("All");
  const [query, setQuery] = useState("");
  const [descending, setDescending] = useState(true);
  const [selected, setSelected] = useState<RequestRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [raw, setRaw] = useState("");
  const [ai, setAi] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  async function refresh() {
    const data = await api<{ requests: RequestRecord[] }>("/api/requests");
    setRequests(data.requests);
  }
  async function switchRole(role: Role) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await api<{ user: User }>("/api/session", {
        method: "POST",
        body: JSON.stringify({ role }),
      });
      setUser(data.user);
      setSelected(null);
      setCreating(false);
      setFilter("All");
      setQuery("");
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      setLoading(false);
    }
  }
  useEffect(() => {
    async function init() {
      try {
        const data = await api<{ user: User | null }>("/api/session");
        if (data.user) {
          setUser(data.user);
          await refresh();
        } else {
          await switchRole("Creator");
        }
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    }
    void init();
  }, []);
  function openCreate() {
    setTitle("");
    setDescription("");
    setRaw("");
    setAi(false);
    setError("");
    setSelected(null);
    setCreating(true);
  }
  function closePanel() {
    setCreating(false);
    setSelected(null);
    setError("");
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api<{ request: RequestRecord }>("/api/requests", {
        method: "POST",
        body: JSON.stringify({ title, description }),
      });
      setRequests((current) => [data.request, ...current]);
      setCreating(false);
      setFilter("All");
      setQuery("");
      setSelected(data.request);
      setNotice("Draft request created.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function extract() {
    setBusy(true);
    setError("");
    try {
      const data = await api<{
        extraction: { title: string; description: string };
      }>("/api/extract", {
        method: "POST",
        body: JSON.stringify({ text: raw }),
      });
      setTitle(data.extraction.title);
      setDescription(data.extraction.description);
      setAi(false);
      setNotice("Fields extracted. Review them before saving.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function transition(status: Status) {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      const data = await api<{ request: RequestRecord }>(
        `/api/requests/${selected.id}/transition`,
        { method: "PATCH", body: JSON.stringify({ status }) },
      );
      setSelected(data.request);
      setRequests((current) =>
        current.map((item) =>
          item.id === data.request.id ? data.request : item,
        ),
      );
      setNotice(`Request ${status.toLowerCase()}.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const visible = requests
    .filter(
      (r) =>
        (filter === "All" || r.status === filter) &&
        `${r.title} ${r.description}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      descending
        ? b.createdAt.localeCompare(a.createdAt)
        : a.createdAt.localeCompare(b.createdAt),
    );
  const nav = (value: Status | "All") => {
    setFilter(value);
    setMobileNav(false);
    setQuery("");
  };
  return (
    <div className="app-shell">
      {mobileNav && (
        <button
          className="mobile-overlay"
          aria-label="Close menu"
          onClick={() => setMobileNav(false)}
        />
      )}
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <ClipboardList size={23} />
          </div>
          <div>
            request<span>desk</span>
            <small>WORKSPACE</small>
          </div>
        </div>
        <div className="sidebar-label">WORKSPACE</div>
        <button
          className={`nav-item ${filter === "All" ? "active" : ""}`}
          onClick={() => nav("All")}
        >
          <LayoutGrid size={18} /> Overview
        </button>
        <button
          className={`nav-item ${filter === "Submitted" ? "active" : ""}`}
          onClick={() => nav("Submitted")}
        >
          <Inbox size={18} /> Pending review{" "}
          <span className="nav-count">
            {requests.filter((r) => r.status === "Submitted").length}
          </span>
        </button>
        {user?.role === "Creator" && (
          <button
            className={`nav-item ${filter === "Draft" ? "active" : ""}`}
            onClick={() => nav("Draft")}
          >
            <FileText size={18} /> Drafts
          </button>
        )}
        <div className="sidebar-label second">HISTORY</div>
        <button
          className={`nav-item ${filter === "Approved" ? "active" : ""}`}
          onClick={() => nav("Approved")}
        >
          <CheckCircle2 size={18} /> Approved
        </button>
        <button
          className={`nav-item ${filter === "Rejected" ? "active" : ""}`}
          onClick={() => nav("Rejected")}
        >
          <XCircle size={18} /> Rejected
        </button>
        <button
          className={`nav-item ${filter === "Cancelled" ? "active" : ""}`}
          onClick={() => nav("Cancelled")}
        >
          <CircleDashed size={18} /> Cancelled
        </button>
        <div className="sidebar-bottom">
          <div className="demo-label">
            <span className="live-dot" /> Demo workspace
          </div>
          <div className="profile">
            <div className="avatar">
              {user?.role === "Reviewer" ? "JC" : "AM"}
            </div>
            <div>
              <strong>{user?.name || "Alex Morgan"}</strong>
              <small>{user?.role || "Creator"}</small>
            </div>
            <ChevronDown size={16} />
            <select
              aria-label="Switch demo role"
              title="Switch demo role"
              disabled={busy}
              value={user?.role || "Creator"}
              onChange={(e) => switchRole(e.target.value as Role)}
            >
              <option value="Creator">Creator</option>
              <option value="Reviewer">Reviewer</option>
            </select>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu"
              aria-label="Open menu"
              onClick={() => setMobileNav(true)}
            >
              <Menu size={22} />
            </button>
            <span>Workspace</span>
            <span className="slash">/</span>
            <strong>Requests</strong>
          </div>
          <div className="role-box">
            <span className="role-dot" /> {user?.role || "Creator"} mode
          </div>
        </header>
        <div className="content">
          <div className="heading">
            <div>
              <div className="eyebrow">REQUEST MANAGEMENT</div>
              <h1>
                {filter === "All"
                  ? "Overview"
                  : filter === "Submitted"
                    ? "Pending review"
                    : `${filter} requests`}
              </h1>
              <p>
                {user?.role === "Reviewer"
                  ? "Review and make decisions on submitted requests."
                  : "Track, manage and submit your requests in one place."}
              </p>
            </div>
            {user?.role === "Creator" && (
              <button className="primary" onClick={openCreate}>
                <Plus size={19} /> New request
              </button>
            )}
          </div>
          <div className="stats">
            <button className="stat" onClick={() => nav("All")}>
              <div className="stat-icon all">
                <ClipboardList size={20} />
              </div>
              <div className="stat-content">
                <span>Total requests</span>
                <strong>{requests.length}</strong>
              </div>
              <ArrowUpRight size={17} className="stat-arrow" />
            </button>
            {(["Submitted", "Approved", "Rejected"] as Status[]).map(
              (status) => {
                const Icon = icons[status];
                return (
                  <button
                    key={status}
                    className="stat"
                    onClick={() => nav(status)}
                  >
                    <div className={`stat-icon ${statusStyle(status)}`}>
                      <Icon size={20} />
                    </div>
                    <div className="stat-content">
                      <span>
                        {status === "Submitted" ? "Pending review" : status}
                      </span>
                      <strong>
                        {requests.filter((r) => r.status === status).length}
                      </strong>
                    </div>
                    <ArrowUpRight size={17} className="stat-arrow" />
                  </button>
                );
              },
            )}
          </div>
          {notice && (
            <div className="notice" role="status">
              <Check size={16} />
              {notice}
              <button
                aria-label="Dismiss message"
                onClick={() => setNotice("")}
              >
                <X size={16} />
              </button>
            </div>
          )}
          {error && !creating && !selected && (
            <div className="error" role="alert">
              {error}
            </div>
          )}
          <section className="table-card">
            <div className="table-heading">
              <div>
                <h2>Requests</h2>
                <p>View and manage request activity.</p>
              </div>
              <div className="filters">
                <label className="search">
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search requests…"
                    aria-label="Search requests"
                  />
                </label>
                <label className="select-filter">
                  <List size={17} />
                  <select
                    aria-label="Filter status"
                    value={filter}
                    onChange={(e) => nav(e.target.value as Status | "All")}
                  >
                    <option value="All">All statuses</option>
                    {statuses
                      .filter((s) => user?.role !== "Reviewer" || s !== "Draft")
                      .map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                  </select>
                </label>
              </div>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Status</th>
                    <th>
                      <button
                        className="sort"
                        onClick={() => setDescending(!descending)}
                      >
                        Created <ArrowDownUp size={13} />
                      </button>
                    </th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((record) => (
                    <tr
                      key={record.id}
                      onClick={() => {
                        setCreating(false);
                        setSelected(record);
                        setError("");
                      }}
                    >
                      <td>
                        <div className="request-cell">
                          <div className="file-icon">
                            <FileText size={20} />
                          </div>
                          <div>
                            <strong>{record.title}</strong>
                            <p>{record.description}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge status={record.status} />
                      </td>
                      <td className="date">{dateLabel(record.createdAt)}</td>
                      <td>
                        <button
                          className="view-button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCreating(false);
                            setSelected(record);
                            setError("");
                          }}
                        >
                          View <ArrowRight size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {loading ? (
              <div className="empty">Loading requests…</div>
            ) : (
              visible.length === 0 && (
                <div className="empty">
                  <Inbox size={32} />
                  <h3>No requests found</h3>
                  <p>
                    {query
                      ? "Try another search term."
                      : "Requests will appear here when they match this view."}
                  </p>
                  {user?.role === "Creator" && (
                    <button className="secondary" onClick={openCreate}>
                      <Plus size={16} /> Create request
                    </button>
                  )}
                </div>
              )
            )}
            <div className="table-footer">
              Showing {visible.length} of {requests.length} requests
            </div>
          </section>
          <div className="footer">
            Request Desk <span>·</span> Prewise Digital assignment
          </div>
        </div>
      </main>
      {(creating || selected) && (
        <div className="drawer-backdrop" onClick={closePanel}>
          <section
            className="drawer"
            aria-label={creating ? "New request" : "Request details"}
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-top">
              <button
                className="icon-button"
                aria-label="Back"
                onClick={closePanel}
              >
                <ArrowLeft size={21} />
              </button>
              <button
                className="icon-button"
                aria-label="Close"
                onClick={closePanel}
              >
                <X size={22} />
              </button>
            </div>
            {creating ? (
              <form className="drawer-body" onSubmit={save}>
                <div className="eyebrow">CREATE REQUEST</div>
                <h2>New request</h2>
                <p>
                  Prepare your request as a draft before submitting it for
                  review.
                </p>
                <button
                  className="ai-button"
                  type="button"
                  onClick={() => setAi(!ai)}
                >
                  <Sparkles size={18} /> Extract with AI{" "}
                  <ChevronDown size={17} />
                </button>
                {ai && (
                  <div className="ai-panel">
                    <label>
                      Describe your request
                      <textarea
                        value={raw}
                        onChange={(e) => setRaw(e.target.value)}
                        placeholder="I need approval for a new monitor for my desk…"
                        rows={4}
                      />
                    </label>
                    <button
                      type="button"
                      className="secondary"
                      disabled={busy || !raw.trim()}
                      onClick={extract}
                    >
                      <Sparkles size={16} />
                      {busy ? "Extracting…" : "Extract fields"}
                    </button>
                  </div>
                )}
                <label>
                  Title <span>*</span>
                  <input
                    required
                    maxLength={120}
                    placeholder="e.g. New equipment request"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </label>
                <label>
                  Description <span>*</span>
                  <textarea
                    required
                    maxLength={3000}
                    rows={7}
                    placeholder="Explain why this request is needed…"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </label>
                {error && (
                  <div role="alert" className="error">
                    {error}
                  </div>
                )}
                <div className="drawer-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={closePanel}
                  >
                    Cancel
                  </button>
                  <button className="primary" disabled={busy}>
                    {busy ? "Saving…" : "Save draft"}
                  </button>
                </div>
              </form>
            ) : (
              selected && (
                <div className="drawer-body">
                  <div className="eyebrow">REQUEST DETAILS</div>
                  <h2>{selected.title}</h2>
                  <Badge status={selected.status} />
                  <div className="detail-meta">
                    <div>
                      <span>CREATED</span>
                      <strong>{dateLabel(selected.createdAt)}</strong>
                    </div>
                    <div>
                      <span>LAST UPDATED</span>
                      <strong>{dateLabel(selected.updatedAt)}</strong>
                    </div>
                  </div>
                  <h3>Description</h3>
                  <p className="description">{selected.description}</p>
                  <div className="workflow">
                    <h3>Request workflow</h3>
                    {(
                      [
                        "Draft",
                        "Submitted",
                        selected.status === "Rejected"
                          ? "Rejected"
                          : selected.status === "Cancelled"
                            ? "Cancelled"
                            : "Approved",
                      ] as Status[]
                    ).map((status, i) => {
                      const done =
                        selected.status === status ||
                        (status === "Draft" && selected.status !== "Draft") ||
                        (status === "Submitted" &&
                          ["Approved", "Rejected"].includes(selected.status));
                      return (
                        <div
                          className={`workflow-item ${done ? "done" : ""}`}
                          key={`${status}-${i}`}
                        >
                          <span>{done ? <Check size={14} /> : i + 1}</span>
                          {status}
                          {selected.status === status && <small>Current</small>}
                        </div>
                      );
                    })}
                  </div>
                  {error && (
                    <div role="alert" className="error">
                      {error}
                    </div>
                  )}
                  <div className="drawer-actions stacked">
                    {user &&
                      actionsFor(selected, user).map((status) => (
                        <button
                          key={status}
                          className={
                            status === "Cancelled" || status === "Rejected"
                              ? "danger"
                              : "primary"
                          }
                          disabled={busy}
                          onClick={() => transition(status)}
                        >
                          {actionLabel[status]}
                        </button>
                      ))}
                  </div>
                </div>
              )
            )}
          </section>
        </div>
      )}
    </div>
  );
}
