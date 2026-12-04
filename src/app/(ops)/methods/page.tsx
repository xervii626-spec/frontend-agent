"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DataTable,
  useClientPage,
  type DataColumn,
} from "@/components/table/DataTable";
import {
  MethodFormModal,
  type MethodFormValues,
} from "@/components/methods/MethodFormModal";
import {
  useCreatePaymentMethodMutation,
  useDeletePaymentMethodMutation,
  useGetPaymentMethodsQuery,
  useUpdatePaymentMethodMutation,
  type AgentPaymentMethod,
} from "@/store/api/agentApi";
import { extractApiError } from "@/lib/extractApiError";
import { MethodLogo } from "@/components/methods/MethodLogo";

type MethodTab = "deposit" | "withdraw";
type StatusFilter = "all" | "Active" | "Inactive";

export default function PaymentMethodsPage() {
  const [tab, setTab] = useState<MethodTab>("deposit");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AgentPaymentMethod | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetPaymentMethodsQuery({ type: tab });
  const [createMethod, { isLoading: creating }] =
    useCreatePaymentMethodMutation();
  const [updateMethod, { isLoading: updating }] =
    useUpdatePaymentMethodMutation();
  const [removeMethod] = useDeletePaymentMethodMutation();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.items ?? []).filter((m) => {
      if (statusFilter === "Active" && !m.isActive) return false;
      if (statusFilter === "Inactive" && m.isActive) return false;
      if (!q) return true;
      const hay =
        `${m.name} ${m.phone ?? ""} ${m.accountName ?? ""} #${m.id}`.toLowerCase();
      return hay.includes(q);
    });
  }, [data?.items, query, statusFilter]);

  const page = useClientPage(filtered, 20);

  useEffect(() => {
    page.setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, query, statusFilter]);

  async function onFormSubmit(values: MethodFormValues) {
    setActionError(null);
    if (editTarget) {
      await updateMethod({
        id: editTarget.id,
        body: {
          name: values.name,
          phone:
            values.type === "deposit" ? values.phone ?? null : null,
          accountName:
            values.type === "deposit" ? values.accountName ?? null : null,
          ...(values.logoUrl !== undefined
            ? { logoUrl: values.logoUrl }
            : {}),
        },
      }).unwrap();
      setEditTarget(null);
      return;
    }
    await createMethod({
      type: values.type,
      name: values.name,
      phone: values.phone,
      accountName: values.accountName,
      logoUrl: values.logoUrl ?? undefined,
    }).unwrap();
    if (values.type !== tab) setTab(values.type);
  }

  async function onToggleActive(row: AgentPaymentMethod, next: boolean) {
    setBusyId(row.id);
    setActionError(null);
    try {
      await updateMethod({ id: row.id, body: { isActive: next } }).unwrap();
    } catch (err) {
      setActionError(extractApiError(err, "Could not update method."));
    } finally {
      setBusyId(null);
    }
  }

  async function onRemove(row: AgentPaymentMethod) {
    const ok = window.confirm(`Remove method "${row.name}"?`);
    if (!ok) return;
    setBusyId(row.id);
    setActionError(null);
    try {
      await removeMethod(row.id).unwrap();
    } catch (err) {
      setActionError(extractApiError(err, "Could not remove method."));
    } finally {
      setBusyId(null);
    }
  }

  const columns = useMemo<DataColumn<AgentPaymentMethod>[]>(
    () => [
      {
        key: "name",
        header: "NAME",
        render: (row) => (
          <span className="flex items-center gap-2.5">
            <MethodLogo logoUrl={row.logoUrl} name={row.name} size={36} />
            <p className="text-sm font-semibold text-[#f5efe0]">{row.name}</p>
          </span>
        ),
      },
      {
        key: "phone",
        header: "PHONE",
        render: (row) => (
          <span className="text-sm tabular-nums text-[#c5bba3]">
            {row.phone || "—"}
          </span>
        ),
      },
      {
        key: "accountName",
        header: "ACCOUNT",
        render: (row) => (
          <span className="text-sm text-[#c5bba3]">
            {row.accountName || "—"}
          </span>
        ),
      },
      {
        key: "status",
        header: "STATUS",
        render: (row) => (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold ${
              row.isActive
                ? "border-[#2ecc71]/40 bg-[rgba(22,90,50,0.4)] text-[#7dffa3]"
                : "border-[#e74c3c]/45 bg-[rgba(120,30,30,0.4)] text-[#ff8f8f]"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                row.isActive ? "bg-[#2ecc71]" : "bg-[#e74c3c]"
              }`}
              aria-hidden
            />
            {row.isActive ? "Active" : "Inactive"}
          </span>
        ),
      },
      {
        key: "actions",
        header: "ACTIONS",
        align: "center",
        render: (row) => (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={busyId === row.id}
              onClick={() => setEditTarget(row)}
              className="rounded border border-[#d4af37]/45 px-2 py-1 text-[0.65rem] font-bold text-[#e8c547] disabled:opacity-50"
            >
              EDIT
            </button>
            <button
              type="button"
              disabled={busyId === row.id}
              onClick={() => onToggleActive(row, !row.isActive)}
              className={`rounded border px-2 py-1 text-[0.65rem] disabled:opacity-50 ${
                row.isActive
                  ? "border-[#e74c3c]/40 text-[#ff8f8f]"
                  : "border-[#2ecc71]/40 text-[#7dffa3]"
              }`}
            >
              {row.isActive ? "DISABLE" : "ENABLE"}
            </button>
            <button
              type="button"
              disabled={busyId === row.id}
              onClick={() => onRemove(row)}
              className="rounded border border-[#3a3220] px-2 py-1 text-[0.65rem] text-[#c5bba3] disabled:opacity-50"
            >
              REMOVE
            </button>
          </div>
        ),
      },
    ],
    [busyId],
  );

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-[family-name:var(--font-cinzel)] text-[1.75rem] font-semibold tracking-[0.14em] text-[#e8c547]">
          PAYMENT METHODS
        </h2>
        <div className="mt-2 h-px max-w-[140px] bg-gradient-to-r from-[#d4af37] via-[#d4af37]/70 to-transparent" />
        <p className="mt-2 text-sm text-[#9a9280]">
          Your players see these for deposit & withdraw
          {typeof data?.items?.length === "number"
            ? ` · ${data.items.length} total`
            : ""}
          {isFetching ? " · refreshing…" : ""}
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-0 flex-1 basis-[220px]">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#d4af37]">
            <SearchIcon />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, phone or account…"
            className="sd-input w-full rounded-lg border border-[#3a3220] bg-[#101010] py-2.5 pl-11 pr-3 text-sm text-[#f5efe0] placeholder:text-[#8a8070]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["deposit", "DEPOSIT"],
              ["withdraw", "WITHDRAW"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-lg px-3 py-2 text-[0.7rem] font-semibold tracking-[0.12em] ${
                tab === id
                  ? "bg-[#d4af37] text-[#1a1205]"
                  : "border border-[#2a2418] text-[#c4b48a] hover:text-[#e8c547]"
              }`}
            >
              {label}
            </button>
          ))}

          <FilterChip
            active={statusFilter === "Active"}
            onClick={() =>
              setStatusFilter(statusFilter === "Active" ? "all" : "Active")
            }
            tone="green"
          >
            <span className="size-1.5 rounded-full bg-[#2ecc71]" aria-hidden />
            ACTIVE
          </FilterChip>
          <FilterChip
            active={statusFilter === "Inactive"}
            onClick={() =>
              setStatusFilter(statusFilter === "Inactive" ? "all" : "Inactive")
            }
            tone="red"
          >
            <span className="size-1.5 rounded-full bg-[#e74c3c]" aria-hidden />
            INACTIVE
          </FilterChip>

          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af37]/45 bg-[#121212] px-3 py-2 text-[0.72rem] font-semibold tracking-[0.12em] text-[#e8c547] transition hover:border-[#d4af37]/75"
          >
            <PlusIcon />
            CREATE
          </button>
        </div>
      </div>

      {actionError ? (
        <p className="rounded-lg border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.25)] px-3 py-2 text-sm text-[#ff8f8f]">
          {actionError}
        </p>
      ) : null}

      {isError && !data ? (
        <div className="rounded-xl border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.2)] px-4 py-6 text-center">
          <p className="text-sm text-[#ff8f8f]">
            {extractApiError(error, "Could not load methods.")}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-md border border-[#d4af37]/50 px-3 py-1.5 text-xs font-semibold text-[#e8c547]"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className={isFetching ? "opacity-80 transition-opacity" : ""}>
          <DataTable
            columns={columns}
            rows={page.rows}
            rowKey={(row) => row.id}
            loading={isLoading && !data}
            loadingText="Loading methods…"
            emptyText={`No ${tab} methods match your filters.`}
            minWidthClass="min-w-[720px]"
            page={page.page}
            limit={page.limit}
            total={page.total}
            onPageChange={page.setPage}
            onLimitChange={page.setLimit}
          />
        </div>
      )}

      {formOpen ? (
        <MethodFormModal
          key={`create-${tab}`}
          defaultType={tab}
          busy={creating}
          onClose={() => setFormOpen(false)}
          onSubmit={onFormSubmit}
        />
      ) : null}

      {editTarget ? (
        <MethodFormModal
          key={`edit-${editTarget.id}`}
          busy={updating}
          initial={{
            type: editTarget.type === "withdraw" ? "withdraw" : "deposit",
            name: editTarget.name,
            phone: editTarget.phone,
            accountName: editTarget.accountName,
            logoUrl: editTarget.logoUrl,
          }}
          onClose={() => setEditTarget(null)}
          onSubmit={onFormSubmit}
        />
      ) : null}
    </div>
  );
}

function FilterChip({
  children,
  active,
  onClick,
  tone,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
  tone: "green" | "red";
}) {
  const activeClass =
    tone === "green"
      ? "border-[#2ecc71]/55 bg-[rgba(22,90,50,0.35)] text-[#7dffa3]"
      : "border-[#e74c3c]/55 bg-[rgba(120,30,30,0.35)] text-[#ff8f8f]";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[0.68rem] font-semibold tracking-[0.12em] transition ${
        active
          ? activeClass
          : "border-[#3a3220] bg-[#121212] text-[#c5bba3] hover:border-[#d4af37]/40"
      }`}
    >
      {children}
    </button>
  );
}

function SearchIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16.5 16.5 4 4" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      aria-hidden
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
