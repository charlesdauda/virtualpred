import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  RiBarChartBoxLine,
  RiCheckLine,
  RiCloseLine,
  RiCoinsLine,
  RiDashboardLine,
  RiGamepadLine,
  RiLogoutBoxRLine,
  RiRefreshLine,
  RiSearchLine,
  RiTimeLine,
  RiUser3Line,
} from "@remixicon/react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/virtualpredlogo.png";
import {
  adminLogout,
  getAdmin,
  getAdminCredits,
  getAdminCustomers,
  getAdminEfootballRequests,
  getAdminOverview,
  getAdminPayment,
  getAdminPayments,
  getPaymentProof,
  reviewAdminEfootballRequest,
  reviewPayment,
  type AdminAccount,
  type AdminEfootballRequest,
  type AdminPayment,
  type EfootballReviewBody,
} from "../lib/adminApi";

type Pane = "overview" | "payments" | "customers" | "credits" | "efootball";

type PaymentRow = {
  id: string;
  packageName: string;
  amountPesewas: number;
  status: string;
  createdAt: string;
  paymentReference: string;
  userName: string;
  userEmail: string;
};

type Overview = Awaited<ReturnType<typeof getAdminOverview>>;

const navItems: Array<{
  key: Pane;
  label: string;
  icon: typeof RiDashboardLine;
}> = [
  { key: "overview", label: "Overview", icon: RiDashboardLine },
  { key: "payments", label: "Payments", icon: RiBarChartBoxLine },
  { key: "customers", label: "Customers", icon: RiUser3Line },
  { key: "credits", label: "Credit history", icon: RiCoinsLine },
  { key: "efootball", label: "eFootball", icon: RiGamepadLine },
];

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState<AdminAccount | null>(null);
  const [pane, setPane] = useState<Pane>("overview");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [customers, setCustomers] = useState<Array<Record<string, unknown>>>([]);
  const [credits, setCredits] = useState<Array<Record<string, unknown>>>([]);
  const [efootballRequests, setEfootballRequests] = useState<
    AdminEfootballRequest[]
  >([]);
  const [efootballStatus, setEfootballStatus] = useState("pending");
  const [statusFilter, setStatusFilter] = useState("pending_review");
  const [search, setSearch] = useState("");
  const [selectedPayment, setSelectedPayment] = useState<AdminPayment | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [
        adminResult,
        overviewResult,
        paymentsResult,
        customersResult,
        creditsResult,
        efootballResult,
      ] = await Promise.all([
        getAdmin(),
        getAdminOverview(),
        getAdminPayments(
          pane === "payments" ? statusFilter : "pending_review",
        ),
        getAdminCustomers(search),
        getAdminCredits(),
        getAdminEfootballRequests(
          pane === "efootball" ? efootballStatus : "pending",
        ),
      ]);

      setAdmin(adminResult.admin);
      setOverview(overviewResult);
      setPayments(paymentsResult.payments);
      setCustomers(customersResult.customers);
      setCredits(creditsResult.transactions);
      setEfootballRequests(efootballResult.requests);
    } catch {
      navigate("/admin/login", { replace: true });
    } finally {
      setLoading(false);
    }
  }, [navigate, pane, search, statusFilter, efootballStatus]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function signOut() {
    await adminLogout().catch(() => undefined);
    navigate("/admin/login", { replace: true });
  }

  async function openPayment(payment: PaymentRow) {
    setError("");

    try {
      const result = await getAdminPayment(payment.id);
      setSelectedPayment(result.payment);
    } catch (openError) {
      setError(
        openError instanceof Error
          ? openError.message
          : "Could not open this payment.",
      );
    }
  }

  async function handleReview(
    paymentId: string,
    decision: "approved" | "rejected",
    note = "",
  ) {
    try {
      await reviewPayment(paymentId, decision, note);
      setSelectedPayment(null);
      await refresh();
    } catch (reviewError) {
      setError(
        reviewError instanceof Error
          ? reviewError.message
          : "Could not review this payment.",
      );
    }
  }

  async function handleEfootballReview(
    requestId: string,
    body: EfootballReviewBody,
  ) {
    await reviewAdminEfootballRequest(requestId, body);
    await refresh();
  }

  return (
    <main className="min-h-dvh bg-[#050706] text-text">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050706]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img src={logo} alt="VirtualPred" className="h-10 w-auto" />
            <div>
              <p className="font-extrabold leading-tight">Admin console</p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                Payments and customers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {admin && (
              <span className="hidden text-sm text-muted sm:block">
                {admin.email}
              </span>
            )}

            <button
              type="button"
              onClick={() => void refresh()}
              aria-label="Refresh dashboard"
              className="grid size-10 place-items-center rounded-xl border border-white/10 text-muted hover:text-text"
            >
              <RiRefreshLine size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm font-semibold text-muted hover:text-text"
            >
              <RiLogoutBoxRLine size={17} aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-7 px-4 py-6 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-9 lg:py-9">
        <aside>
          <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
            Workspace
          </p>

          <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1">
            {navItems.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setPane(key)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold transition ${
                  pane === key
                    ? "bg-green text-bg"
                    : "text-muted hover:bg-white/4 hover:text-text"
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                {label}

                {key === "payments" &&
                  (overview?.metrics.pendingReview ?? 0) > 0 && (
                    <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs text-white">
                      {overview?.metrics.pendingReview ?? 0}
                    </span>
                  )}
              </button>
            ))}
          </nav>

          <div className="mt-8 hidden rounded-2xl border border-white/10 bg-white/2.5 p-4 text-xs leading-5 text-muted lg:block">
            <p className="font-bold text-text">Manual review</p>
            <p className="mt-1">
              Match the payment amount and transaction ID against the Telecel
              wallet before approving.
            </p>
          </div>
        </aside>

        <section className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-green">
                Payment operations
              </p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                {paneTitle(pane)}
              </h1>
            </div>

            {pane === "payments" && (
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="min-h-10 rounded-xl border border-white/10 bg-[#0b0e0c] px-3 text-sm text-text outline-none focus:border-green"
              >
                <option value="pending_review">Pending review</option>
                <option value="awaiting_payment">Awaiting payment</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="all">All payments</option>
              </select>
            )}

            {pane === "efootball" && (
              <select
                value={efootballStatus}
                onChange={(event) => setEfootballStatus(event.target.value)}
                className="min-h-10 rounded-xl border border-white/10 bg-[#0b0e0c] px-3 text-sm text-text outline-none focus:border-green"
              >
                <option value="pending">Pending requests</option>
                <option value="fulfilled">Fulfilled</option>
                <option value="rejected">Rejected</option>
                <option value="all">All requests</option>
              </select>
            )}

            {pane === "customers" && (
              <label className="flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-[#0b0e0c] px-3 text-muted focus-within:border-green">
                <RiSearchLine size={17} aria-hidden="true" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by email"
                  className="w-44 bg-transparent text-sm text-text outline-none placeholder:text-muted/70"
                />
              </label>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-red-500/30 bg-red-950/20 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </p>
          )}

          {loading ? (
            <p className="py-16 text-center text-muted">
              Loading admin data…
            </p>
          ) : (
            <div className="mt-6">
              {pane === "overview" && overview && (
                <OverviewPane overview={overview} onOpen={openPayment} />
              )}

              {pane === "payments" && (
                <PaymentsPane payments={payments} onOpen={openPayment} />
              )}

              {pane === "efootball" && (
                <EfootballPane
                  requests={efootballRequests}
                  onReview={handleEfootballReview}
                />
              )}

              {pane === "customers" && (
                <CustomersPane customers={customers} />
              )}

              {pane === "credits" && (
                <CreditsPane transactions={credits} />
              )}
            </div>
          )}
        </section>
      </div>

      {selectedPayment && (
        <ReviewModal
          payment={selectedPayment}
          onClose={() => setSelectedPayment(null)}
          onDecide={handleReview}
        />
      )}
    </main>
  );
}

function paneTitle(pane: Pane) {
  return {
    overview: "Overview",
    payments: "Payments",
    customers: "Customers",
    credits: "Credit history",
    efootball: "eFootball requests",
  }[pane];
}

function OverviewPane({
  overview,
  onOpen,
}: {
  overview: Overview;
  onOpen: (payment: PaymentRow) => void;
}) {
  const { metrics, dailyRevenue, recentPayments } = overview;

  const chart = useMemo(() => {
    const revenueByDay = new Map(
      dailyRevenue.map((row) => [
        String(row.day),
        Number(row.revenuePesewas) / 100,
      ]),
    );

    return Array.from({ length: 14 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (13 - index));
      const key = date.toISOString().slice(0, 10);

      return {
        key,
        label: date.toLocaleDateString("en-GH", { day: "numeric" }),
        value: revenueByDay.get(key) ?? 0,
      };
    });
  }, [dailyRevenue]);

  const maximum = Math.max(...chart.map((item) => item.value), 1);

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Needs review"
          value={String(metrics.pendingReview)}
          icon={<RiTimeLine size={19} />}
          tone="amber"
        />
        <MetricCard
          label="Approved payments"
          value={String(metrics.approvedPayments)}
          icon={<RiCheckLine size={19} />}
          tone="green"
        />
        <MetricCard
          label="Verified revenue"
          value={`GH₵${metrics.revenueGhs.toLocaleString("en-GH")}`}
          icon={<RiBarChartBoxLine size={19} />}
          tone="cyan"
        />
        <MetricCard
          label="Credits issued"
          value={metrics.creditsIssued.toLocaleString("en-GH")}
          icon={<RiCoinsLine size={19} />}
          tone="red"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.3fr_.7fr]">
        <section className="rounded-2xl border border-white/10 bg-[#090c0a] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-extrabold">Verified revenue</h2>
              <p className="mt-1 text-xs text-muted">
                Daily approved payments · last 14 days
              </p>
            </div>
            <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-muted">
              GHS
            </span>
          </div>

          <div className="mt-6 flex h-48 items-end gap-2 border-b border-white/10 pb-2 sm:gap-3">
            {chart.map((item) => (
              <div
                key={item.key}
                title={`${item.label}: GH₵${item.value}`}
                className="group flex h-full min-w-0 flex-1 flex-col justify-end"
              >
                <div
                  className="min-h-1 rounded-t-md bg-linear-to-t from-green/50 to-green"
                  style={{
                    height: `${Math.max((item.value / maximum) * 84, item.value ? 8 : 3)}%`,
                    opacity: item.value ? 1 : 0.25,
                  }}
                />
                <span className="mt-2 truncate text-center text-[10px] text-muted">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#090c0a] p-5 sm:p-6">
          <h2 className="font-extrabold">At a glance</h2>
          <div className="mt-4 space-y-3">
            <SummaryRow
              label="Customers"
              value={metrics.customers.toLocaleString("en-GH")}
            />
            <SummaryRow
              label="Waiting for payment"
              value={String(metrics.awaitingPayment)}
            />
            <SummaryRow
              label="Rejected"
              value={String(metrics.rejectedPayments)}
            />
            <SummaryRow
              label="Awaiting review"
              value={String(metrics.pendingReview)}
              highlight
            />
          </div>

          <p className="mt-5 rounded-xl bg-amber-400/6 p-3 text-xs leading-5 text-amber-100/80">
            Verify the transaction in the Telecel wallet before approving.
          </p>
        </section>
      </div>

      <section className="mt-5 rounded-2xl border border-white/10 bg-[#090c0a] p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-extrabold">Latest payment activity</h2>
          <span className="text-xs text-muted">Most recent 8</span>
        </div>

        <PaymentsTable
          payments={recentPayments}
          onOpen={onOpen}
        />
      </section>
    </>
  );
}

function MetricCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  tone: "amber" | "green" | "cyan" | "red";
}) {
  const styles = {
    amber: "border-amber-400/20 bg-amber-300/10 text-amber-300",
    green: "border-green/20 bg-green/10 text-green",
    cyan: "border-cyan-300/20 bg-cyan-300/10 text-cyan-300",
    red: "border-red-400/20 bg-red-300/10 text-red-300",
  };

  return (
    <article className="rounded-2xl border border-white/10 bg-[#090c0a] p-4 sm:p-5">
      <span
        className={`grid size-9 place-items-center rounded-xl border ${styles[tone]}`}
      >
        {icon}
      </span>
      <p className="mt-4 text-xs font-semibold text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
    </article>
  );
}

function SummaryRow({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between border-b border-white/6 pb-3 text-sm last:border-0">
      <span className="text-muted">{label}</span>
      <span className={highlight ? "font-extrabold text-amber-300" : "font-bold"}>
        {value}
      </span>
    </div>
  );
}

function PaymentsPane({
  payments,
  onOpen,
}: {
  payments: AdminPayment[];
  onOpen: (payment: PaymentRow) => void;
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#090c0a] p-4 sm:p-6">
      <PaymentsTable payments={payments} onOpen={onOpen} />
    </section>
  );
}

function EfootballPane({
  requests,
  onReview,
}: {
  requests: AdminEfootballRequest[];
  onReview: (id: string, body: EfootballReviewBody) => Promise<void>;
}) {
  if (requests.length === 0) {
    return <EmptyPanel text="No eFootball requests in this view." />;
  }

  return (
    <div className="space-y-3">
      {requests.map((request) => (
        <EfootballRequestCard
          key={request.id}
          request={request}
          onReview={onReview}
        />
      ))}
    </div>
  );
}

function EfootballRequestCard({
  request,
  onReview,
}: {
  request: AdminEfootballRequest;
  onReview: (id: string, body: EfootballReviewBody) => Promise<void>;
}) {
  const [bookingCode, setBookingCode] = useState("");
  const [kickoffAt, setKickoffAt] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function fulfill() {
    if (!bookingCode.trim() || !kickoffAt) {
      setError("Enter the booking code and kickoff time.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      await onReview(request.id, {
        decision: "fulfilled",
        bookingCode: bookingCode.trim(),
        kickoffAt: new Date(kickoffAt).toISOString(),
        note: note.trim(),
      });
    } catch (reviewError) {
      setError(
        reviewError instanceof Error
          ? reviewError.message
          : "Could not fulfill this request.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function reject() {
    if (!note.trim()) {
      setError("Enter a reason so the customer knows why it was declined.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      await onReview(request.id, {
        decision: "rejected",
        note: note.trim(),
      });
    } catch (reviewError) {
      setError(
        reviewError instanceof Error
          ? reviewError.message
          : "Could not reject this request.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-2xl border border-white/10 bg-[#090c0a] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-extrabold">{request.userName}</h2>
          <p className="mt-1 text-xs text-muted">
            {request.userEmail} · {request.userPhone}
          </p>
          <p className="mt-2 text-xs text-muted">
            Requested{" "}
            {new Date(request.createdAt).toLocaleString("en-GH", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
            {" · "}
            Fee: {request.creditsCharged} credits
          </p>
        </div>

        <span className="rounded-full bg-amber-400/10 px-3 py-1 text-xs font-bold capitalize text-amber-300">
          {request.status}
        </span>
      </div>

      {request.status === "fulfilled" && (
        <div className="mt-4 rounded-xl border border-green/20 bg-green/5 p-4 text-sm">
          <p>
            <strong>Booking code:</strong> {request.bookingCode}
          </p>
          {request.kickoffAt && (
            <p className="mt-2 text-muted">
              Kickoff:{" "}
              {new Date(request.kickoffAt).toLocaleString("en-GH", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          )}
        </div>
      )}

      {request.status === "rejected" && request.adminNote && (
        <p className="mt-3 text-sm text-muted">
          Decline reason: {request.adminNote}
        </p>
      )}

      {request.status === "pending" && (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-muted">
              Booking code
              <input
                value={bookingCode}
                onChange={(event) => setBookingCode(event.target.value)}
                maxLength={200}
                placeholder="Enter the code"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-[#050706] px-3 text-sm text-text outline-none focus:border-green"
              />
            </label>

            <label className="text-xs font-bold text-muted">
              Kickoff time
              <input
                type="datetime-local"
                value={kickoffAt}
                onChange={(event) => setKickoffAt(event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-[#050706] px-3 text-sm text-text outline-none focus:border-green"
              />
            </label>
          </div>

          <label className="mt-3 block text-xs font-bold text-muted">
            Note
            <textarea
              rows={2}
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Required if you reject the request"
              className="mt-1.5 w-full resize-y rounded-xl border border-white/10 bg-[#050706] p-3 text-sm text-text outline-none focus:border-green"
            />
          </label>

          {error && (
            <p role="alert" className="mt-3 text-sm text-red-300">
              {error}
            </p>
          )}

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void reject()}
              className="min-h-10 rounded-full border border-red-400/40 px-4 text-sm font-bold text-red-300 disabled:opacity-50"
            >
              Reject and refund
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void fulfill()}
              className="min-h-10 rounded-full bg-green px-4 text-sm font-extrabold text-bg disabled:opacity-50"
            >
              {busy ? "Saving…" : "Send booking code"}
            </button>
          </div>
        </>
      )}
    </article>
  );
}

function PaymentsTable({
  payments,
  onOpen,
}: {
  payments: PaymentRow[];
  onOpen: (payment: PaymentRow) => void;
}) {
  if (payments.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted">
        No matching payments.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-180 text-left text-sm">
        <thead className="text-[11px] uppercase tracking-[0.12em] text-muted">
          <tr>
            <th className="pb-3 font-bold">Customer</th>
            <th className="pb-3 font-bold">Package</th>
            <th className="pb-3 font-bold">Amount</th>
            <th className="pb-3 font-bold">Status</th>
            <th className="pb-3 font-bold">Date</th>
            <th className="pb-3 text-right font-bold">&nbsp;</th>
          </tr>
        </thead>

        <tbody>
          {payments.map((payment) => (
            <tr key={payment.id} className="border-t border-white/6">
              <td className="py-3 pr-4">
                <p className="font-bold">{payment.userName}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {payment.userEmail}
                </p>
              </td>
              <td className="py-3 pr-4">
                {payment.packageName}
                <p className="mt-0.5 font-mono text-[10px] text-muted">
                  {payment.paymentReference}
                </p>
              </td>
              <td className="py-3 pr-4 font-extrabold">
                GH₵{(payment.amountPesewas / 100).toLocaleString("en-GH")}
              </td>
              <td className="py-3 pr-4">
                <StatusBadge status={payment.status} />
              </td>
              <td className="py-3 pr-4 text-xs text-muted">
                {new Date(payment.createdAt).toLocaleDateString("en-GH")}
              </td>
              <td className="py-3 text-right">
                <button
                  type="button"
                  onClick={() => onOpen(payment)}
                  className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-bold hover:border-green/50"
                >
                  Review
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending_review: "bg-amber-400/10 text-amber-300",
    awaiting_payment: "bg-white/6 text-muted",
    approved: "bg-green/10 text-green",
    rejected: "bg-red-400/10 text-red-300",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
        styles[status] ?? "bg-white/10 text-muted"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function CustomersPane({
  customers,
}: {
  customers: Array<Record<string, unknown>>;
}) {
  if (customers.length === 0) {
    return <EmptyPanel text="No customers found." />;
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#090c0a] p-4 sm:p-6">
      <table className="w-full min-w-180 text-left text-sm">
        <thead className="text-[11px] uppercase tracking-[0.12em] text-muted">
          <tr>
            <th className="pb-3">Customer</th>
            <th className="pb-3">Phone</th>
            <th className="pb-3">Credits</th>
            <th className="pb-3">Approved spend</th>
            <th className="pb-3">Joined</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => (
            <tr
              key={String(customer.id)}
              className="border-t border-white/6"
            >
              <td className="py-3">
                <p className="font-bold">{String(customer.fullName)}</p>
                <p className="text-xs text-muted">{String(customer.email)}</p>
              </td>
              <td className="py-3 text-muted">{String(customer.phone)}</td>
              <td className="py-3 font-bold">
                {String(customer.creditBalance)}
              </td>
              <td className="py-3 font-bold">
                GH₵
                {(Number(customer.paidPesewas) / 100).toLocaleString("en-GH")}
              </td>
              <td className="py-3 text-xs text-muted">
                {new Date(String(customer.createdAt)).toLocaleDateString("en-GH")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CreditsPane({
  transactions,
}: {
  transactions: Array<Record<string, unknown>>;
}) {
  if (transactions.length === 0) {
    return (
      <EmptyPanel text="Credit history will appear after the first approved payment." />
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#090c0a] p-4 sm:p-6">
      <table className="w-full min-w-175 text-left text-sm">
        <thead className="text-[11px] uppercase tracking-[0.12em] text-muted">
          <tr>
            <th className="pb-3">Customer</th>
            <th className="pb-3">Action</th>
            <th className="pb-3">Credits</th>
            <th className="pb-3">Balance after</th>
            <th className="pb-3">Admin</th>
            <th className="pb-3">Date</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((entry) => (
            <tr key={String(entry.id)} className="border-t border-white/6">
              <td className="py-3">
                <p className="font-bold">{String(entry.userName)}</p>
                <p className="text-xs text-muted">{String(entry.userEmail)}</p>
              </td>
              <td className="py-3">
                {String(entry.kind).replaceAll("_", " ")}
                <p className="text-[10px] text-muted">
                  {String(entry.paymentReference ?? entry.note ?? "")}
                </p>
              </td>
              <td className="py-3 font-extrabold text-green">
                +{String(entry.amount)}
              </td>
              <td className="py-3">{String(entry.balanceAfter)}</td>
              <td className="py-3 text-muted">
                {String(entry.adminEmail ?? "—")}
              </td>
              <td className="py-3 text-xs text-muted">
                {new Date(String(entry.createdAt)).toLocaleDateString("en-GH")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EmptyPanel({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#090c0a] p-12 text-center text-sm text-muted">
      {text}
    </div>
  );
}

function ReviewModal({
  payment,
  onClose,
  onDecide,
}: {
  payment: AdminPayment;
  onClose: () => void;
  onDecide: (
    id: string,
    decision: "approved" | "rejected",
    note?: string,
  ) => Promise<void>;
}) {
  const [proofUrl, setProofUrl] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!payment.hasProof) return;

    let active = true;
    let objectUrl = "";

    getPaymentProof(payment.id)
      .then((url) => {
        objectUrl = url;

        if (active) {
          setProofUrl(url);
        } else {
          URL.revokeObjectURL(url);
        }
      })
      .catch((proofError) => {
        if (active) {
          setError(
            proofError instanceof Error
              ? proofError.message
              : "Could not load screenshot proof.",
          );
        }
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [payment.id, payment.hasProof]);

  async function decide(decision: "approved" | "rejected") {
    if (decision === "rejected" && !note.trim()) {
      setError("Add a reason before rejecting this payment.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      await onDecide(payment.id, decision, note.trim());
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-title"
    >
      <div className="my-6 w-full max-w-2xl rounded-3xl border border-white/10 bg-[#0a0d0b] p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-green">
              Payment review
            </p>
            <h2 id="review-title" className="mt-2 text-2xl font-extrabold">
              {payment.packageName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-9 place-items-center rounded-full border border-white/10 text-muted hover:text-text"
          >
            <RiCloseLine size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 rounded-2xl bg-white/[0.035] p-4 text-sm sm:grid-cols-2">
          <Detail
            label="Customer"
            value={`${payment.userName} · ${payment.userEmail}`}
          />
          <Detail
            label="Amount"
            value={`GH₵${(payment.amountPesewas / 100).toLocaleString("en-GH")}`}
          />
          <Detail
            label="Payment reference"
            value={payment.paymentReference}
            mono
          />
          <Detail
            label="Confirmation message"
            value={
              payment.confirmationMessage ||
              payment.momoTransactionId ||
              "Not submitted"
            }
          />
          <Detail label="Sender name" value={payment.senderName || "—"} />
          <Detail label="Sender phone" value={payment.senderPhone || "—"} />
          <Detail
            label="Award"
            value={
              payment.accessDays > 0
                ? `Unlimited for ${payment.accessDays} days`
                : `${payment.credits} credits`
            }
          />
          <Detail
            label="Submitted"
            value={
              payment.submittedAt
                ? new Date(payment.submittedAt).toLocaleString("en-GH")
                : "—"
            }
          />
        </div>

        {payment.hasProof &&
          (proofUrl ? (
            <img
              src={proofUrl}
              alt="Payment proof screenshot"
              className="mt-4 max-h-72 w-full rounded-xl border border-white/10 bg-black object-contain"
            />
          ) : (
            <p className="mt-4 text-sm text-muted">
              {error || "Loading screenshot proof…"}
            </p>
          ))}

        {payment.status === "pending_review" && (
          <>
            <label className="mt-5 block text-sm font-bold text-muted">
              Review note{" "}
              <span className="font-normal">
                (required when rejecting)
              </span>
              <textarea
                rows={3}
                maxLength={500}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Add an explanation for the customer if needed"
                className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-[#050706] p-3 text-sm text-text outline-none focus:border-green"
              />
            </label>

            {error && (
              <p role="alert" className="mt-3 text-sm text-red-300">
                {error}
              </p>
            )}

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void decide("rejected")}
                className="min-h-11 rounded-full border border-red-400/40 px-4 font-bold text-red-300 hover:bg-red-400/10 disabled:opacity-50"
              >
                Reject payment
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void decide("approved")}
                className="min-h-11 rounded-full bg-green px-4 font-extrabold text-bg hover:brightness-110 disabled:opacity-50"
              >
                Approve and release credits
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Detail({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <p className={`mt-1 break-all font-semibold ${mono ? "font-mono" : ""}`}>
        {value}
      </p>
    </div>
  );
}