"use client";
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useUser, useVertical, VERTICAL_LABELS, VERTICAL_BADGE, type Vertical } from "./layout";
import { dentalServiceCatalog } from "../dental/content/services";
import { my360ProgramCatalog } from "../my360/programs";
import { ADMIN_ROLES, LEAD_ALL_ROLES, hasRole } from "../lib/roles";

type Appointment = {
  id: string;
  city: string;
  name: string;
  phone: string;
  status: string;
  created_at: string;
  status_changed_by: string | null;
  status_changed_at: string | null;
  assigned_to: string | null;
  assigned_to_name: string | null;
  channel: string | null;
  note: string | null;
  created_by: string | null;
  vertical: string | null;
  service: string | null;
};

type Agent = {
  id: string;
  name: string;
  roles: string[];
  is_active: boolean;
};

/** The stat cards, counted by the server over the active segment. */
type LeadStats = { total: number; today: number; pending: number; booked: number };
const EMPTY_STATS: LeadStats = { total: 0, today: 0, pending: 0, booked: 0 };

// The status list the call-centre agents pick from (client request, Dec 2026).
//
// Pipeline entry: every lead arrives as "pending" (nobody has looked at it yet)
// and stays there until an agent picks one of the statuses after it. Both lead
// writers insert 'pending' explicitly; backend/sql/006_lead_status_pending.sql
// owns the column default.
//
// Retired statuses are NOT rewritten in the database: leads that already carry
// one keep it, still render with their label (STATUS_LABELS) and stay
// filterable (RETIRED_STATUS_OPTIONS). They are just no longer offered as a
// choice. A row whose current status is retired shows it as its selected option.
const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "complaint", label: "Complaint" },
  { value: "out_of_area", label: "Out of Area" },
  { value: "unreachable", label: "Unreachable" },
  { value: "duplicate", label: "Duplicate" },
  { value: "unavailable_service", label: "Unavailable Service" },
  { value: "other_requests", label: "Other Requests" },
  { value: "overpriced", label: "Overpriced" },
  { value: "by_mistake", label: "By Mistake" },
  { value: "not_eligible", label: "Not Eligible" },
  { value: "dental", label: "Dental" },
  { value: "booked", label: "Booked" },
];

// Statuses agents used until Dec 2026. Offered in the status FILTER only, so
// the leads that still carry them can be found.
const RETIRED_STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "new", label: "Inquiry" },
  { value: "no_answer", label: "No Answer" },
  { value: "wrong_no", label: "Wrong No" },
  { value: "out_of_jeddah", label: "Out of Jeddah" },
  { value: "out_of_riyadh", label: "Out of Riyadh" },
  { value: "not_interested", label: "Not Interested" },
];

// Placeholder on the service dropdown — it lists dental pages, My360 programs,
// or both, depending on the active vertical.
const SERVICE_FILTER_LABEL: Partial<Record<Vertical, string>> = {
  all: "All Pages & Programs",
  dental: "All Dental Pages",
  my360: "All My360 Programs",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  complaint: "Complaint",
  out_of_area: "Out of Area",
  unreachable: "Unreachable",
  duplicate: "Duplicate",
  unavailable_service: "Unavailable Service",
  other_requests: "Other Requests",
  overpriced: "Overpriced",
  by_mistake: "By Mistake",
  not_eligible: "Not Eligible",
  dental: "Dental",
  booked: "Booked",
  // Legacy values — retained so existing records still display a readable label.
  new: "Inquiry",
  out_of_jeddah: "Out of Jeddah",
  out_of_riyadh: "Out of Riyadh",
  wrong_no: "Wrong No",
  no_answer: "No Answer",
  not_interested: "Not Interested",
  contacted: "Contacted",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
};

const statusLabel = (s: string) =>
  STATUS_LABELS[s] || (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

// How often an open dashboard pulls in newly arrived leads. Refreshes are
// silent, so this cadence costs the viewer nothing visually — and since a
// refresh is now one page of rows plus four counts, it costs the server
// next to nothing either.
const REFRESH_MS = 30_000;

// Typing in the search box waits this long for the next keystroke before
// asking the server; every keystroke used to re-filter 10,000 rows in the browser.
const SEARCH_DEBOUNCE_MS = 300;

// The server hands back one page at a time; filtering, paging and the stat
// counts all happen in SQL (app/lib/leads-query.ts). Rendering the whole
// result set is what made the leads view crawl: each row carries a status
// <select>, an assignee <select> and action buttons, so 10,000 leads was well
// over a hundred thousand DOM nodes on a single blocking render. There is no
// "All" page size for that reason.
const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [25, 50, 100, 200, 500];

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-500/10 text-amber-700 ring-1 ring-amber-500/20",
  complaint: "bg-red-500/10 text-red-700 ring-1 ring-red-500/20",
  out_of_area: "bg-slate-500/10 text-slate-600 ring-1 ring-slate-500/20",
  unreachable: "bg-orange-500/10 text-orange-700 ring-1 ring-orange-500/20",
  duplicate: "bg-slate-500/10 text-slate-600 ring-1 ring-slate-500/20",
  unavailable_service: "bg-slate-500/10 text-slate-600 ring-1 ring-slate-500/20",
  other_requests: "bg-blue-500/10 text-blue-700 ring-1 ring-blue-500/20",
  overpriced: "bg-red-500/10 text-red-700 ring-1 ring-red-500/20",
  by_mistake: "bg-slate-500/10 text-slate-600 ring-1 ring-slate-500/20",
  not_eligible: "bg-slate-500/10 text-slate-600 ring-1 ring-slate-500/20",
  dental: "bg-teal-500/10 text-teal-700 ring-1 ring-teal-500/20",
  booked: "bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20",
  // Legacy values
  new: "bg-blue-500/10 text-blue-700 ring-1 ring-blue-500/20",
  out_of_jeddah: "bg-slate-500/10 text-slate-600 ring-1 ring-slate-500/20",
  out_of_riyadh: "bg-slate-500/10 text-slate-600 ring-1 ring-slate-500/20",
  wrong_no: "bg-red-500/10 text-red-700 ring-1 ring-red-500/20",
  no_answer: "bg-amber-500/10 text-amber-700 ring-1 ring-amber-500/20",
  not_interested: "bg-red-500/10 text-red-700 ring-1 ring-red-500/20",
  contacted: "bg-amber-500/10 text-amber-700 ring-1 ring-amber-500/20",
  confirmed: "bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20",
  cancelled: "bg-red-500/10 text-red-700 ring-1 ring-red-500/20",
  completed: "bg-slate-500/10 text-slate-600 ring-1 ring-slate-500/20",
};

const STAT_ICONS: Record<string, React.ReactNode> = {
  total: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V19.5a2.25 2.25 0 002.25 2.25h.75" /></svg>,
  today: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>,
  pending: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>,
  confirmed: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
};

export default function Dashboard() {
  const user = useUser();
  const vertical = useVertical();
  // The page of leads on screen, and the counts the server computed alongside it.
  const [leads, setLeads] = useState<Appointment[]>([]);
  const [scoped, setScoped] = useState(0);
  const [stats, setStats] = useState<LeadStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  // Distinct from `loading`: a background refresh must never blank the table,
  // it only spins the refresh icon.
  const [refreshing, setRefreshing] = useState(false);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterCity, setFilterCity] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterService, setFilterService] = useState("");
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectingAll, setSelectingAll] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [filterAgent, setFilterAgent] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({ name: "", phone: "", city: "Jeddah", channel: "Call" as string, note: "", otherChannel: "" });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const canExport = hasRole(user?.roles, ...ADMIN_ROLES) || user?.can_export;
  const canAssign = hasRole(user?.roles, ...ADMIN_ROLES);
  const canDelete = hasRole(user?.roles, "super_admin");

  // What is being looked at, as the API takes it. The vertical (and the dental
  // page / My360 program, when one is chosen) plus the structural city/agent
  // filters bound the stat cards and the "of Y" denominator; status and the
  // search box narrow only the table, so the Pending / Booked cards keep
  // showing the full breakdown of the segment while an agent searches. That
  // split is the server's (see app/lib/leads-query.ts) — here it is one string.
  const listQuery = useMemo(() => {
    const p = new URLSearchParams();
    if (vertical !== "all") p.set("vertical", vertical);
    if (filterService) p.set("service", filterService);
    if (filterCity) p.set("city", filterCity);
    if (filterStatus) p.set("status", filterStatus);
    if (filterAgent) p.set("agent", filterAgent);
    if (debouncedSearch) p.set("q", debouncedSearch);
    return p.toString();
  }, [vertical, filterService, filterCity, filterStatus, filterAgent, debouncedSearch]);

  // Any change to what is being looked at starts again at the first page —
  // staying on page 12 of a freshly narrowed search is never what was meant.
  // Derived rather than reset in an effect: the page number is stored together
  // with the filters it was chosen under and reads as 1 the moment they
  // differ, so a filter change is exactly one fetch, not "old page, then page 1".
  const pageKey = `${listQuery}|${pageSize}`;
  const [pageState, setPageState] = useState({ page: 1, key: pageKey });
  const setPage = useCallback((n: number) => setPageState({ page: n, key: pageKey }), [pageKey]);
  // Clamped, too: a poll or a delete can shrink the result set under an open
  // page, and the last page that still exists is where the user should land —
  // never an empty table. `total` is 0 until the first response, which reads
  // as page 1, exactly where the first load starts anyway.
  const [total, setTotal] = useState(0);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(pageState.key === pageKey ? pageState.page : 1, pageCount);

  // Superseded requests must not paint: a slow page-2 response landing after a
  // fast page-3 one would put the wrong rows under the right pager. Every
  // fetch takes a sequence number, aborts the one before it, and only the
  // newest is allowed to write state.
  const reqSeq = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const loadedOnce = useRef(false);

  // Only the very first load is allowed to blank the table for a spinner —
  // every later fetch (poll, filter change, page turn) just spins the refresh
  // icon. Flipping `loading` on every poll is what made the portal look like
  // it was permanently reloading.
  const fetchAppointments = useCallback(async () => {
    const seq = ++reqSeq.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    if (loadedOnce.current) setRefreshing(true);
    else setLoading(true);
    try {
      const qs = new URLSearchParams(listQuery);
      qs.set("page", String(page));
      qs.set("size", String(pageSize));
      const res = await fetch(`/api/appointments?${qs}`, { signal: controller.signal });
      const json = await res.json();
      if (seq !== reqSeq.current) return;
      if (res.ok) {
        setLeads(json.data || []);
        setTotal(json.total ?? 0);
        setScoped(json.scoped ?? 0);
        setStats(json.stats ?? EMPTY_STATS);
      }
    } catch { /* aborted, or offline — the next fetch sorts it out */ }
    if (seq !== reqSeq.current) return;
    loadedOnce.current = true;
    setLoading(false);
    setRefreshing(false);
  }, [listQuery, page, pageSize]);

  // Only the people who can reassign a lead need the list to assign it to.
  // Keyed on the derived boolean, not on user.roles — an array dependency is a
  // fresh reference on every render and would refetch the team forever.
  const fetchAgents = useCallback(async () => {
    if (!canAssign) return;
    try {
      const res = await fetch("/api/team");
      const json = await res.json();
      if (res.ok) {
        setAgents((json.data || []).filter((m: Agent) => hasRole(m.roles, "agent") && m.is_active));
      }
    } catch { /* silent */ }
  }, [canAssign]);

  // `fetchAppointments` changes identity with the page, page size and filters,
  // so this is also what refetches on every change to what is being looked at.
  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  // Keep pulling in new leads, but only while the tab is actually being looked
  // at — a dashboard left open in a background tab used to poll all day for
  // nobody. Returning to the tab refreshes at once, so the list is current the
  // moment it is back on screen rather than up to REFRESH_MS stale.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = undefined;
    };
    const start = () => {
      stop();
      timer = setInterval(() => fetchAppointments(), REFRESH_MS);
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else {
        fetchAppointments();
        start();
      }
    };
    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [fetchAppointments]);

  // The search box drives the query only once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  // A service filter that isn't offered by the newly selected vertical would
  // stay active and silently empty the list — e.g. picking a dental page, then
  // flipping to My360, or to Medical (which has no service dropdown at all).
  // Drop the filter whenever it stops being selectable.
  useEffect(() => {
    if (!filterService) return;
    const stillOffered =
      vertical === "all" ||
      (vertical === "dental" && dentalServiceCatalog.some((s) => s.slug === filterService)) ||
      (vertical === "my360" && my360ProgramCatalog.some((s) => s.slug === filterService));
    if (!stillOffered) setFilterService("");
  }, [vertical, filterService]);

  const rangeStart = (page - 1) * pageSize;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  // The header checkbox works on the page in view; "Select all N matching"
  // below reaches past it to every lead behind the current filters.
  const allOnPageSelected = leads.length > 0 && leads.every((a) => selectedIds.has(a.id));

  const toggleSelectAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) leads.forEach((a) => next.delete(a.id));
      else leads.forEach((a) => next.add(a.id));
      return next;
    });
  };

  const selectAllMatching = async () => {
    setSelectingAll(true);
    try {
      const qs = new URLSearchParams(listQuery);
      qs.set("mode", "ids");
      const res = await fetch(`/api/appointments?${qs}`);
      const json = await res.json();
      if (res.ok) setSelectedIds(new Set<string>(json.ids || []));
    } catch { /* silent */ }
    setSelectingAll(false);
  };

  // One request for every lead behind the current filters (the server gzips
  // it), narrowed to the selection when there is one. Same columns as always.
  const getExportData = async () => {
    const qs = new URLSearchParams(listQuery);
    qs.set("mode", "export");
    let matching: Appointment[] = [];
    try {
      const res = await fetch(`/api/appointments?${qs}`);
      const json = await res.json();
      if (res.ok) matching = json.data || [];
    } catch { /* silent */ }
    if (selectedIds.size > 0) matching = matching.filter((a) => selectedIds.has(a.id));
    return matching.map((a) => ({
      Name: a.name,
      Phone: a.phone,
      City: a.city,
      Status: statusLabel(a.status),
      Date: new Date(a.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
    }));
  };

  const exportCSV = async () => {
    const rows = await getExportData();
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => `"${String(r[h as keyof typeof r]).replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `appointments-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  // xlsx / jspdf are heavy (~1MB source combined) and only needed when an
  // export button is clicked, so they are imported on demand instead of being
  // bundled into the dashboard page.
  const exportExcel = async () => {
    const rows = await getExportData();
    if (!rows.length) return;
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Appointments");
    XLSX.writeFile(wb, `appointments-${new Date().toISOString().slice(0, 10)}.xlsx`);
    setShowExportMenu(false);
  };

  const exportPDF = async () => {
    const rows = await getExportData();
    if (!rows.length) return;
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]);
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("My Clinic — Appointments", 14, 18);
    doc.setFontSize(9);
    doc.text(`Exported: ${new Date().toLocaleString("en-GB")}`, 14, 25);
    autoTable(doc, {
      startY: 30,
      head: [Object.keys(rows[0])],
      body: rows.map((r) => Object.values(r)),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [0, 77, 153] },
    });
    doc.save(`appointments-${new Date().toISOString().slice(0, 10)}.pdf`);
    setShowExportMenu(false);
  };

  // Status and assignment changes update the row and the open modal in place,
  // then refetch in the background so the stat cards (and the row's place
  // under a status filter) catch up with the server.
  const updateStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch("/api/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      if (res.ok) {
        const data = await res.json();
        const changedBy = data.status_changed_by || null;
        const changedAt = data.status_changed_at || null;
        setLeads((prev) =>
          prev.map((a) => (a.id === id ? { ...a, status: newStatus, status_changed_by: changedBy, status_changed_at: changedAt } : a))
        );
        if (selectedAppointment?.id === id) {
          setSelectedAppointment({ ...selectedAppointment, status: newStatus, status_changed_by: changedBy, status_changed_at: changedAt });
        }
        fetchAppointments();
      }
    } catch { /* silent */ }
  };

  const assignLead = async (appointmentId: string, agentId: string) => {
    const agent = agents.find((a) => a.id === agentId);
    try {
      const res = await fetch("/api/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: appointmentId, assigned_to: agentId || null, assigned_to_name: agent?.name || null }),
      });
      if (res.ok) {
        setLeads((prev) =>
          prev.map((a) => (a.id === appointmentId ? { ...a, assigned_to: agentId || null, assigned_to_name: agent?.name || null } : a))
        );
        if (selectedAppointment?.id === appointmentId) {
          setSelectedAppointment({ ...selectedAppointment, assigned_to: agentId || null, assigned_to_name: agent?.name || null });
        }
        fetchAppointments();
      }
    } catch { /* silent */ }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError("");
    setCreateLoading(true);
    const channel = createForm.channel === "Other" ? (createForm.otherChannel || "Other") : createForm.channel;
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: createForm.name,
          phone: createForm.phone,
          city: createForm.city,
          channel,
          note: createForm.note || null,
          manual: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.data) {
        setShowCreateModal(false);
        setCreateForm({ name: "", phone: "", city: "Jeddah", channel: "Call", note: "", otherChannel: "" });
        // Newest first, so the new lead lands on page 1 (when it matches the
        // filters). Moving the page refetches by itself.
        if (page !== 1) setPage(1);
        else fetchAppointments();
      } else {
        setCreateError(data.error || "Failed to create lead");
      }
    } catch {
      setCreateError("Network error");
    }
    setCreateLoading(false);
  };

  const dropFromSelection = (ids: Iterable<string>) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.delete(id);
      return next;
    });
  };

  const deleteLead = async (id: string) => {
    try {
      const res = await fetch("/api/appointments", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setLeads((prev) => prev.filter((a) => a.id !== id));
        dropFromSelection([id]);
        if (selectedAppointment?.id === id) setSelectedAppointment(null);
        fetchAppointments();
      }
    } catch { /* silent */ }
    setDeleteConfirmId(null);
  };

  const bulkDeleteLeads = async () => {
    const idsToDelete = Array.from(selectedIds);
    if (idsToDelete.length === 0) return;
    try {
      const res = await fetch("/api/appointments", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: idsToDelete }),
      });
      if (res.ok) {
        setLeads((prev) => prev.filter((a) => !selectedIds.has(a.id)));
        if (selectedAppointment && selectedIds.has(selectedAppointment.id)) setSelectedAppointment(null);
        setSelectedIds(new Set());
        fetchAppointments();
      }
    } catch { /* silent */ }
    setShowBulkDeleteConfirm(false);
  };

  // Human-readable label for the active scope, shown beside the page title.
  // `service` is shared by the dental pages and the My360 programs, so look in both.
  const scopeServiceName = filterService
    ? dentalServiceCatalog.find((s) => s.slug === filterService)?.en ??
      my360ProgramCatalog.find((s) => s.slug === filterService)?.en
    : null;
  const scopeLabel = scopeServiceName
    ? `${VERTICAL_LABELS[vertical]} · ${scopeServiceName}`
    : VERTICAL_LABELS[vertical];

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-8">
      {/* Welcome + Refresh */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg font-bold text-slate-900">Appointments</h1>
            {canAssign && (
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${VERTICAL_BADGE[vertical]}`}>
                {scopeLabel}
              </span>
            )}
          </div>
          {hasRole(user?.roles, "agent") && !hasRole(user?.roles, ...LEAD_ALL_ROLES) && (
            <p className="text-xs text-slate-400 mt-0.5">Showing your assigned leads</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setShowCreateModal(true); setCreateError(""); }}
            className="bg-[#004d99] text-white px-3.5 py-2 rounded-lg text-sm font-semibold hover:bg-[#003d7a] transition-all flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
            Add Lead
          </button>
          <button
            onClick={() => fetchAppointments()}
            disabled={refreshing}
            className="p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-600 disabled:cursor-not-allowed"
            title={refreshing ? "Refreshing…" : "Refresh"}
          >
            <svg className={`w-4.5 h-4.5 ${refreshing ? "animate-spin" : ""}`} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182M2.985 19.644l3.181-3.182" />
            </svg>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
        {[
          { label: "Total Requests", value: stats.total, key: "total", accent: "text-[#004d99]", bg: "bg-[#004d99]/5" },
          { label: "Today", value: stats.today, key: "today", accent: "text-emerald-600", bg: "bg-emerald-50" },
          { label: "Pending", value: stats.pending, key: "pending", accent: "text-amber-600", bg: "bg-amber-50" },
          { label: "Booked", value: stats.booked, key: "confirmed", accent: "text-emerald-600", bg: "bg-emerald-50" },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-slate-200/80 p-4 md:p-5">
            <div className={`w-9 h-9 rounded-lg ${stat.bg} ${stat.accent} flex items-center justify-center mb-3`}>
              {STAT_ICONS[stat.key]}
            </div>
            <p className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">{stat.value}</p>
            <p className="text-xs text-slate-400 font-medium mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3 md:p-4 mb-4 md:mb-6">
        <div className="flex flex-col md:flex-row gap-2 md:gap-3">
          <div className="flex-1 relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
            <input
              type="text"
              placeholder="Search name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-[#004d99]/20 focus:border-[#004d99] transition-all placeholder:text-slate-300"
            />
          </div>
          <select value={filterCity} onChange={(e) => setFilterCity(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#004d99]/20 focus:border-[#004d99] text-slate-600">
            <option value="">All Cities</option>
            <option value="Jeddah">Jeddah</option>
            <option value="Riyadh">Riyadh</option>
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#004d99]/20 focus:border-[#004d99] text-slate-600">
            <option value="">All Status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
            <optgroup label="Old statuses">
              {RETIRED_STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </optgroup>
          </select>
          {(vertical === "dental" || vertical === "my360" || vertical === "all") && (
            <select value={filterService} onChange={(e) => setFilterService(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#004d99]/20 focus:border-[#004d99] text-slate-600">
              <option value="">{SERVICE_FILTER_LABEL[vertical] ?? "All Pages"}</option>
              {vertical !== "my360" && (
                <optgroup label="Dental pages">
                  {dentalServiceCatalog.map((s) => (
                    <option key={s.slug} value={s.slug}>{s.en}</option>
                  ))}
                </optgroup>
              )}
              {vertical !== "dental" && (
                <optgroup label="My360 programs">
                  {my360ProgramCatalog.map((s) => (
                    <option key={s.slug} value={s.slug}>{s.en}</option>
                  ))}
                </optgroup>
              )}
            </select>
          )}
          {canAssign && (
            <select value={filterAgent} onChange={(e) => setFilterAgent(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#004d99]/20 focus:border-[#004d99] text-slate-600">
              <option value="">All Agents</option>
              <option value="unassigned">Unassigned</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Count + Export */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <p className="text-xs text-slate-400 font-medium">
            {selectedIds.size > 0 ? `${selectedIds.size} selected — ` : ""}{total} of {scoped} appointments
          </p>
          {canExport && allOnPageSelected && total > leads.length && selectedIds.size < total && (
            <button
              onClick={selectAllMatching}
              disabled={selectingAll}
              className="text-xs font-semibold text-[#004d99] hover:underline disabled:opacity-50 disabled:cursor-wait"
            >
              {selectingAll ? "Selecting…" : `Select all ${total} matching`}
            </button>
          )}
          {selectedIds.size > 0 && (
            <button
              onClick={() => setSelectedIds(new Set())}
              className="text-xs font-semibold text-slate-400 hover:text-slate-600 hover:underline"
            >
              Clear selection
            </button>
          )}
          {canDelete && selectedIds.size > 0 && (
            <button
              onClick={() => setShowBulkDeleteConfirm(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 hover:border-red-300 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
              Delete ({selectedIds.size})
            </button>
          )}
        </div>
        {canExport && (
          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-600 hover:border-[#004d99]/40 hover:text-[#004d99] transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>
              Export{selectedIds.size > 0 ? ` (${selectedIds.size})` : ""}
            </button>
            {showExportMenu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setShowExportMenu(false)} />
                <div className="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-xl border border-slate-200 py-1 z-40 min-w-[140px]">
                  <button onClick={exportExcel} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                    <span className="w-5 text-center text-emerald-600 font-bold text-[10px]">XLS</span> Excel
                  </button>
                  <button onClick={exportCSV} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                    <span className="w-5 text-center text-blue-600 font-bold text-[10px]">CSV</span> CSV
                  </button>
                  <button onClick={exportPDF} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                    <span className="w-5 text-center text-red-600 font-bold text-[10px]">PDF</span> PDF
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 border-2 border-slate-200 border-t-[#004d99] rounded-full animate-spin" />
          </div>
        ) : leads.length === 0 ? (
          <div className="text-center py-20">
            <svg className="w-12 h-12 text-slate-200 mx-auto mb-3" fill="none" stroke="currentColor" strokeWidth={1} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V19.5a2.25 2.25 0 002.25 2.25h.75" /></svg>
            <p className="text-slate-400 text-sm font-medium">No appointments found</p>
            <p className="text-slate-300 text-xs mt-1">Try adjusting your filters</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100">
                    {canExport && (
                      <th className="w-10 px-3 py-3">
                        <input type="checkbox" checked={allOnPageSelected} onChange={toggleSelectAll} className="w-3.5 h-3.5 rounded border-slate-300 text-[#004d99] cursor-pointer" />
                      </th>
                    )}
                    <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Patient</th>
                    <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Phone</th>
                    <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">City</th>
                    <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Status</th>
                    {canAssign && (
                      <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Assigned To</th>
                    )}
                    <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Date</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {leads.map((a) => (
                    <tr key={a.id} className={`hover:bg-slate-50/80 transition-colors group ${selectedIds.has(a.id) ? "bg-[#004d99]/5" : ""}`}>
                      {canExport && (
                        <td className="w-10 px-3 py-3.5">
                          <input type="checkbox" checked={selectedIds.has(a.id)} onChange={() => toggleSelect(a.id)} className="w-3.5 h-3.5 rounded border-slate-300 text-[#004d99] cursor-pointer" />
                        </td>
                      )}
                      <td className="px-5 py-3.5"><p className="font-semibold text-slate-800 text-sm">{a.name}</p></td>
                      <td className="px-5 py-3.5"><a href={`tel:${a.phone}`} className="text-[#004d99] font-medium text-sm hover:underline">{a.phone}</a></td>
                      <td className="px-5 py-3.5 text-sm text-slate-600">{a.city}</td>
                      <td className="px-5 py-3.5">
                        <div className="relative inline-block">
                          <select value={a.status} onChange={(e) => updateStatus(a.id, e.target.value)} className={`${STATUS_COLORS[a.status] || STATUS_COLORS.pending} text-[11px] font-semibold pl-2.5 pr-6 py-1 rounded-md border-0 cursor-pointer appearance-none`}>
                            {!STATUS_OPTIONS.some((s) => s.value === a.status) && a.status && (
                              <option value={a.status}>{statusLabel(a.status)}</option>
                            )}
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                          </select>
                          <svg className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 opacity-70" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                        </div>
                        {a.status_changed_by && (
                          <p className="text-[10px] text-slate-400 mt-1 leading-tight">
                            {a.status_changed_by}{a.status_changed_at && <> &middot; {new Date(a.status_changed_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</>}
                          </p>
                        )}
                      </td>
                      {canAssign && (
                        <td className="px-5 py-3.5">
                          <select
                            value={a.assigned_to || ""}
                            onChange={(e) => assignLead(a.id, e.target.value)}
                            className={`text-[11px] font-medium px-2 py-1 rounded-md border cursor-pointer ${a.assigned_to ? "bg-teal-50 text-teal-700 border-teal-200" : "bg-slate-50 text-slate-400 border-slate-200"}`}
                          >
                            <option value="">Unassigned</option>
                            {agents.map((ag) => (
                              <option key={ag.id} value={ag.id}>{ag.name}</option>
                            ))}
                          </select>
                        </td>
                      )}
                      <td className="px-5 py-3.5">
                        <p className="text-sm text-slate-600">{new Date(a.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</p>
                        <p className="text-xs text-slate-300">{new Date(a.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <button onClick={() => setSelectedAppointment(a)} className="opacity-0 group-hover:opacity-100 text-[#004d99] hover:text-[#003d7a] text-sm font-medium transition-opacity">View</button>
                          {canDelete && (
                            <button onClick={() => setDeleteConfirmId(a.id)} className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-opacity" title="Delete lead">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100/80">
              {leads.map((a) => (
                <div key={a.id} className="px-4 py-3.5 active:bg-slate-50 transition-colors cursor-pointer" onClick={() => setSelectedAppointment(a)}>
                  <div className="flex justify-between items-start mb-1.5">
                    <div>
                      <p className="font-semibold text-slate-800 text-sm">{a.name}</p>
                      <a href={`tel:${a.phone}`} className="text-[#004d99] text-xs font-medium" onClick={(e) => e.stopPropagation()}>{a.phone}</a>
                    </div>
                    <span className={`${STATUS_COLORS[a.status] || STATUS_COLORS.pending} text-[10px] font-semibold px-2 py-0.5 rounded-md`}>
                      {statusLabel(a.status)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-[11px] text-slate-400">{a.city}</p>
                    {a.assigned_to_name && (
                      <span className="text-[10px] bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded font-medium">{a.assigned_to_name}</span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">{new Date(a.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
                  {a.status_changed_by && (
                    <p className="text-[10px] text-slate-400 mt-0.5">{a.status_changed_by}{a.status_changed_at && <> &middot; {new Date(a.status_changed_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</>}</p>
                  )}
                </div>
              ))}
            </div>

            {/* Pager. Hidden when everything already fits, so the common
                "today's leads" view stays uncluttered. */}
            {(pageCount > 1 || total > PAGE_SIZE_OPTIONS[0]) && (
              <div className="px-4 md:px-5 py-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                  <label htmlFor="page-size">Show</label>
                  <select
                    id="page-size"
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer bg-white"
                  >
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                  <span className="hidden sm:inline">
                    {leads.length === 0
                      ? "no leads"
                      : `${rangeStart + 1}\u2013${rangeStart + leads.length} of ${total}`}
                  </span>
                </div>

                {pageCount > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setPage(page - 1)}
                      disabled={page === 1}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed cursor-pointer"
                    >
                      Prev
                    </button>
                    {/* A window around the current page — 161 page buttons would
                        wrap the toolbar at every screen size. */}
                    {Array.from({ length: pageCount }, (_, i) => i + 1)
                      .filter((n) => n === 1 || n === pageCount || Math.abs(n - page) <= 1)
                      .map((n, i, shown) => (
                        <React.Fragment key={n}>
                          {i > 0 && n - shown[i - 1] > 1 && (
                            <span className="px-1 text-slate-300 text-xs">…</span>
                          )}
                          <button
                            onClick={() => setPage(n)}
                            className={`min-w-[1.9rem] px-2 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                              n === page
                                ? "bg-[#004d99] text-white"
                                : "text-slate-600 hover:bg-slate-100"
                            }`}
                          >
                            {n}
                          </button>
                        </React.Fragment>
                      ))}
                    <button
                      onClick={() => setPage(page + 1)}
                      disabled={page === pageCount}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Detail Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setSelectedAppointment(null)}>
          <div className="bg-white rounded-t-2xl md:rounded-2xl shadow-2xl shadow-slate-900/10 w-full md:max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 pt-5 pb-4 flex justify-between items-start border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-400 font-medium mb-0.5">Appointment Details</p>
                <h3 className="text-lg font-bold text-slate-900">{selectedAppointment.name}</h3>
              </div>
              <button onClick={() => setSelectedAppointment(null)} className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-slate-300 hover:text-slate-500">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="px-6 py-4 space-y-3">
              {[
                { label: "Phone", value: selectedAppointment.phone, isPhone: true },
                { label: "City", value: selectedAppointment.city },
                { label: "Channel", value: selectedAppointment.channel || "Website" },
                { label: "Created By", value: selectedAppointment.created_by || "Landing Page" },
                { label: "Submitted", value: new Date(selectedAppointment.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) },
              ].map((field) => (
                <div key={field.label} className="flex justify-between items-center">
                  <span className="text-xs text-slate-400 font-medium">{field.label}</span>
                  {field.isPhone ? (
                    <a href={`tel:${field.value}`} className="text-sm font-semibold text-[#004d99] hover:underline">{field.value}</a>
                  ) : (
                    <span className="text-sm font-semibold text-slate-700">{field.value}</span>
                  )}
                </div>
              ))}
              {selectedAppointment.note && (
                <div>
                  <span className="text-xs text-slate-400 font-medium block mb-1">Note</span>
                  <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-3 py-2">{selectedAppointment.note}</p>
                </div>
              )}
              {canAssign && (
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-400 font-medium">Assigned To</span>
                  <select
                    value={selectedAppointment.assigned_to || ""}
                    onChange={(e) => assignLead(selectedAppointment.id, e.target.value)}
                    className={`text-[11px] font-medium px-2 py-1 rounded-md border cursor-pointer ${selectedAppointment.assigned_to ? "bg-teal-50 text-teal-700 border-teal-200" : "bg-slate-50 text-slate-400 border-slate-200"}`}
                  >
                    <option value="">Unassigned</option>
                    {agents.map((ag) => (
                      <option key={ag.id} value={ag.id}>{ag.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="pt-1">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-400 font-medium">Status</span>
                  <div className="relative inline-block">
                    <select value={selectedAppointment.status} onChange={(e) => updateStatus(selectedAppointment.id, e.target.value)} className={`${STATUS_COLORS[selectedAppointment.status] || STATUS_COLORS.pending} text-[11px] font-semibold pl-2.5 pr-6 py-1 rounded-md border-0 cursor-pointer appearance-none`}>
                      {!STATUS_OPTIONS.some((s) => s.value === selectedAppointment.status) && selectedAppointment.status && (
                        <option value={selectedAppointment.status}>{statusLabel(selectedAppointment.status)}</option>
                      )}
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                    <svg className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 opacity-70" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                  </div>
                </div>
                {selectedAppointment.status_changed_by && (
                  <p className="text-[10px] text-slate-400 text-right mt-1">
                    {selectedAppointment.status_changed_by}{selectedAppointment.status_changed_at && <> &middot; {new Date(selectedAppointment.status_changed_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</>}
                  </p>
                )}
              </div>
            </div>
            <div className="px-6 pb-6 pt-2 space-y-2">
              <div className="flex gap-2">
                <a href={`tel:${selectedAppointment.phone}`} className="flex-1 bg-[#004d99] text-white text-center py-2.5 rounded-lg font-semibold text-sm hover:bg-[#003d7a] transition-all flex items-center justify-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" /></svg>
                  Call
                </a>
                <a href={`https://wa.me/${selectedAppointment.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer" className="flex-1 bg-[#25D366] text-white text-center py-2.5 rounded-lg font-semibold text-sm hover:bg-[#1da851] transition-all flex items-center justify-center gap-2">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" /></svg>
                  WhatsApp
                </a>
              </div>
              {canDelete && (
                <button
                  onClick={() => setDeleteConfirmId(selectedAppointment.id)}
                  className="w-full bg-red-50 text-red-600 py-2.5 rounded-lg font-semibold text-sm hover:bg-red-100 transition-all flex items-center justify-center gap-2 border border-red-100"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                  Delete Lead
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Create Lead Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 pt-5 pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Add Lead</h3>
              <p className="text-xs text-slate-400 mt-0.5">Create a manual lead entry</p>
            </div>
            <form onSubmit={handleCreateLead} className="px-6 py-5 space-y-4">
              {createError && <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg font-medium border border-red-100">{createError}</div>}
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">Patient Name</label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  placeholder="Full name"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">Phone</label>
                <input
                  type="tel"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  placeholder="+966 5XX XXX XXXX"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">City</label>
                <select
                  value={createForm.city}
                  onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm"
                >
                  <option value="Jeddah">Jeddah</option>
                  <option value="Riyadh">Riyadh</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">Channel</label>
                <div className="flex gap-2">
                  {["Call", "WhatsApp", "Other"].map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setCreateForm({ ...createForm, channel: ch })}
                      className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                        createForm.channel === ch
                          ? "bg-[#004d99] text-white border-[#004d99]"
                          : "bg-white text-slate-600 border-slate-200 hover:border-[#004d99]/40"
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>
              {createForm.channel === "Other" && (
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">Channel Name</label>
                  <input
                    type="text"
                    value={createForm.otherChannel}
                    onChange={(e) => setCreateForm({ ...createForm, otherChannel: e.target.value })}
                    placeholder="e.g. Walk-in, Email, Referral..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm"
                    required
                  />
                </div>
              )}
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">Note <span className="text-slate-300 normal-case">(optional)</span></label>
                <textarea
                  value={createForm.note}
                  onChange={(e) => setCreateForm({ ...createForm, note: e.target.value })}
                  placeholder="Add any additional notes about this lead..."
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm resize-none"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="flex-1 bg-slate-100 text-slate-600 py-2.5 rounded-lg font-semibold text-sm hover:bg-slate-200 transition-all">Cancel</button>
                <button type="submit" disabled={createLoading} className="flex-1 bg-[#004d99] text-white py-2.5 rounded-lg font-semibold text-sm hover:bg-[#003d7a] transition-all disabled:opacity-50">
                  {createLoading ? "Creating..." : "Create Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setDeleteConfirmId(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 pt-6 pb-4 text-center">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Delete Lead</h3>
              <p className="text-sm text-slate-500">Are you sure you want to delete this lead? This action cannot be undone.</p>
            </div>
            <div className="px-6 pb-6 flex gap-2">
              <button onClick={() => setDeleteConfirmId(null)} className="flex-1 bg-slate-100 text-slate-600 py-2.5 rounded-lg font-semibold text-sm hover:bg-slate-200 transition-all">Cancel</button>
              <button onClick={() => deleteLead(deleteConfirmId)} className="flex-1 bg-red-600 text-white py-2.5 rounded-lg font-semibold text-sm hover:bg-red-700 transition-all">Delete</button>
            </div>
          </div>
        </div>
      )}
      {/* Bulk Delete Confirmation Modal */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowBulkDeleteConfirm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 pt-6 pb-4 text-center">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Delete {selectedIds.size} Lead{selectedIds.size > 1 ? "s" : ""}</h3>
              <p className="text-sm text-slate-500">Are you sure you want to delete {selectedIds.size} selected lead{selectedIds.size > 1 ? "s" : ""}? This action cannot be undone.</p>
            </div>
            <div className="px-6 pb-6 flex gap-2">
              <button onClick={() => setShowBulkDeleteConfirm(false)} className="flex-1 bg-slate-100 text-slate-600 py-2.5 rounded-lg font-semibold text-sm hover:bg-slate-200 transition-all">Cancel</button>
              <button onClick={bulkDeleteLeads} className="flex-1 bg-red-600 text-white py-2.5 rounded-lg font-semibold text-sm hover:bg-red-700 transition-all">Delete All</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
