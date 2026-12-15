import React, { useCallback, useEffect, useState } from "react";
import {
  FileDown,
  Info,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import {
  downloadClientInvoice,
  fetchClientLedger,
  fetchClientWallet,
} from "../../../../api/clientUserApis";
import { useT } from "../../../../i18n/index.jsx";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  InlineNotice,
  PageHeader,
  Pagination,
  Skeleton,
  StatCard,
  errorText,
  formatDate,
  formatMoney,
  humanize,
} from "../../clientUi";

const PAGE_SIZE = 20;

const KINDS = [
  {
    value: "all",
    labelKey: "client.finance.kind.all",
    label: "All",
  },
  {
    value: "order_payment",
    labelKey: "client.finance.kind.orderPayment",
    label: "Payments",
  },
  {
    value: "refund",
    labelKey: "client.finance.kind.refund",
    label: "Refunds",
  },
  {
    value: "refund_card",
    labelKey: "client.finance.kind.refundCard",
    label: "Card refunds",
  },
  {
    value: "credit",
    labelKey: "client.finance.kind.credit",
    label: "Credit added",
  },
  {
    value: "credit_applied",
    labelKey: "client.finance.kind.creditApplied",
    label: "Credit used",
  },
  {
    value: "adjustment",
    labelKey: "client.finance.kind.adjustment",
    label: "Adjustments",
  },
];

const KIND_BY_VALUE = {
  order_payment: {
    labelKey: "client.finance.entry.orderPayment",
    label: "Payment",
    tone: "slate",
  },
  refund: {
    labelKey: "client.finance.entry.refund",
    label: "Refund",
    tone: "green",
  },
  refund_card: {
    labelKey: "client.finance.entry.refundCard",
    label: "Card refund",
    tone: "green",
  },
  credit: {
    labelKey: "client.finance.entry.credit",
    label: "Credit added",
    tone: "green",
  },
  credit_applied: {
    labelKey: "client.finance.entry.creditApplied",
    label: "Credit used",
    tone: "indigo",
  },
  adjustment: {
    labelKey: "client.finance.entry.adjustment",
    label: "Adjustment",
    tone: "amber",
  },
};

const LEDGER_GRID =
  "md:grid-cols-[7rem_minmax(0,1fr)_7.5rem_8rem_7rem]";

function kindLabel(kind, t) {
  const entry = KIND_BY_VALUE[kind];
  if (!entry) return humanize(kind || "");
  return t(entry.labelKey, entry.label);
}

function amountLabel(row) {
  const value = Number(row.amount) || 0;
  const sign = value < 0 ? "−" : "+";
  return `${sign}${formatMoney(Math.abs(value), row.currency || "EUR")}`;
}

export default function ClientFinance() {
  const t = useT();
  const [wallet, setWallet] = useState(null);
  const [walletLoading, setWalletLoading] = useState(true);
  const [walletError, setWalletError] = useState("");
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [ledgerLoading, setLedgerLoading] = useState(true);
  const [ledgerError, setLedgerError] = useState("");
  const [kind, setKind] = useState("all");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [downloadingId, setDownloadingId] = useState(null);
  const [invoiceError, setInvoiceError] = useState("");

  useEffect(() => {
    let active = true;
    setWalletLoading(true);
    setWalletError("");
    fetchClientWallet()
      .then((data) => {
        if (active) setWallet(data || null);
      })
      .catch((err) => {
        if (!active) return;
        setWalletError(
          errorText(
            err,
            t(
              "client.finance.walletError",
              "We could not load your balance.",
            ),
            t,
          ),
        );
      })
      .finally(() => {
        if (active) setWalletLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey, t]);

  useEffect(() => {
    let active = true;
    setLedgerLoading(true);
    setLedgerError("");
    fetchClientLedger({
      page,
      limit: PAGE_SIZE,
      ...(kind !== "all" ? { kind } : {}),
    })
      .then((response) => {
        if (!active) return;
        setRows(Array.isArray(response?.data) ? response.data : []);
        setMeta(response?.meta || { page, totalPages: 1, total: 0 });
      })
      .catch((err) => {
        if (!active) return;
        setLedgerError(
          errorText(
            err,
            t(
              "client.finance.loadError",
              "We could not load your transactions.",
            ),
            t,
          ),
        );
      })
      .finally(() => {
        if (active) setLedgerLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kind, page, reloadKey, t]);

  const refresh = () => setReloadKey((key) => key + 1);

  const changeKind = (value) => {
    setInvoiceError("");
    setKind(value);
    setPage(1);
  };

  const handleInvoice = useCallback(
    async (row) => {
      setInvoiceError("");
      setDownloadingId(row.id);
      try {
        const blob = await downloadClientInvoice(row.orderId);
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `germany-assist-invoice-${row.orderId}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      } catch {
        setInvoiceError(
          t(
            "client.finance.invoiceError",
            "We could not download that invoice. Try again.",
          ),
        );
      } finally {
        setDownloadingId(null);
      }
    },
    [t],
  );

  const hasFilter = kind !== "all";

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("client.finance.title", "Finance")}
        description={t(
          "client.finance.description",
          "Your payments, refunds and credit on Germany Assist.",
        )}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={walletLoading || ledgerLoading}
            onClick={refresh}
          >
            {t("client.common.refresh", "Refresh")}
          </Button>
        }
      />

      {walletError && (
        <InlineNotice tone="error">{walletError}</InlineNotice>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1.15fr]">
        <StatCard
          label={t("client.finance.creditLabel", "Refunds & credit")}
          value={
            walletError
              ? "—"
              : formatMoney(wallet?.balance || 0, wallet?.currency)
          }
          hint={t(
            "client.finance.creditHint",
            "Usable on future orders",
          )}
          icon={Wallet}
          tone="green"
          loading={walletLoading}
        />
        <StatCard
          label={t("client.finance.spentLabel", "Total spent")}
          value={
            walletError
              ? "—"
              : formatMoney(wallet?.totalSpent || 0, wallet?.currency)
          }
          hint={t("client.finance.spentHint", "Across all your orders")}
          icon={ShoppingBag}
          tone="sky"
          loading={walletLoading}
        />
        <Card className="p-5 sm:col-span-2 xl:col-span-1">
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-paper-line bg-paper-subtle text-ink-600">
              <Info size={17} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] font-medium text-ink-950">
                {t(
                  "client.finance.creditNoteTitle",
                  "Credit stays on your account",
                )}
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-500">
                {t(
                  "client.finance.creditNoteBody",
                  "Refunds and credit can only be used on future orders. They cannot be withdrawn to a bank account.",
                )}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={t("client.finance.filterLabel", "Filter by type")}
        >
          {KINDS.map((option) => {
            const active = kind === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => changeKind(option.value)}
                className={`inline-flex min-h-11 items-center rounded-full border px-3.5 text-[12.5px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                  active
                    ? "border-solid bg-solid text-on-solid hover:bg-solid-hover"
                    : "border-paper-line bg-white text-ink-700 hover:border-ink-300 hover:text-ink-950"
                }`}
              >
                {t(option.labelKey, option.label)}
              </button>
            );
          })}
        </div>
        {!ledgerLoading && !ledgerError && (
          <p className="text-[12px] text-ink-500" aria-live="polite">
            {t("client.finance.countLabel", "{count} transactions", {
              count: meta.total ?? rows.length,
            })}
          </p>
        )}
      </div>

      {invoiceError && (
        <InlineNotice tone="error">{invoiceError}</InlineNotice>
      )}

      {ledgerError ? (
        <ErrorState message={ledgerError} onRetry={refresh} />
      ) : ledgerLoading ? (
        <Card>
          <CardHeader
            title={t("client.finance.ledgerTitle", "Transactions")}
            description={t(
              "client.finance.ledgerDescription",
              "Every payment, refund and credit on your account.",
            )}
          />
          <div className="divide-y divide-ink-100" aria-hidden="true">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-2/5" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
          <p role="status" className="sr-only">
            {t("client.finance.loading", "Loading your transactions…")}
          </p>
        </Card>
      ) : (
        <Card>
          <CardHeader
            title={t("client.finance.ledgerTitle", "Transactions")}
            description={t(
              "client.finance.ledgerDescription",
              "Every payment, refund and credit on your account.",
            )}
          />
          {rows.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title={
                hasFilter
                  ? t(
                      "client.finance.emptyFilteredTitle",
                      "No transactions of this type",
                    )
                  : t(
                      "client.finance.emptyTitle",
                      "No transactions yet",
                    )
              }
              description={
                hasFilter
                  ? t(
                      "client.finance.emptyFilteredBody",
                      "Try another filter, or show all transactions.",
                    )
                  : t(
                      "client.finance.emptyBody",
                      "Payments, refunds and credit appear here after your first order.",
                    )
              }
              action={
                hasFilter ? (
                  <Button
                    variant="secondary"
                    onClick={() => changeKind("all")}
                  >
                    {t("client.finance.clearFilter", "Show all")}
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <div
                className={`hidden border-b border-paper-line bg-paper-subtle px-5 py-2.5 md:grid md:items-center md:gap-4 ${LEDGER_GRID}`}
                aria-hidden="true"
              >
                {[
                  t("client.finance.col.date", "Date"),
                  t("client.finance.col.description", "Description"),
                  t("client.finance.col.type", "Type"),
                  t("client.finance.col.amount", "Amount"),
                  t("client.finance.col.invoice", "Invoice"),
                ].map((label) => (
                  <span
                    key={label}
                    className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-500"
                  >
                    {label}
                  </span>
                ))}
              </div>

              <ul className="divide-y divide-ink-100">
                {rows.map((row) => {
                  const value = Number(row.amount) || 0;
                  const positive = value >= 0;
                  const canDownload =
                    Boolean(row.orderId) &&
                    ["order_payment", "refund", "refund_card"].includes(
                      row.kind,
                    );
                  return (
                    <li
                      key={row.id}
                      className={`px-4 py-4 md:grid md:items-center md:gap-4 md:px-5 md:py-3 ${LEDGER_GRID}`}
                    >
                      <div className="flex items-start justify-between gap-3 md:contents">
                        <div className="min-w-0 md:col-start-2 md:row-start-1">
                          <p className="text-[13.5px] font-medium leading-5 text-ink-950">
                            {row.description ||
                              row.serviceTitle ||
                              kindLabel(row.kind, t)}
                          </p>
                          {(row.serviceTitle || row.orderId) && (
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-ink-500">
                              {row.serviceTitle && (
                                <span className="min-w-0 truncate">
                                  {row.serviceTitle}
                                </span>
                              )}
                              {row.orderId && (
                                <span className="font-mono text-[10.5px]">
                                  {t(
                                    "client.finance.orderRef",
                                    "Order #{id}",
                                    { id: row.orderId },
                                  )}
                                </span>
                              )}
                            </p>
                          )}
                        </div>
                        <p
                          className={`shrink-0 font-mono text-[13px] font-medium md:col-start-4 md:row-start-1 md:text-right ${
                            positive ? "text-emerald-700" : "text-ink-950"
                          }`}
                        >
                          {amountLabel(row)}
                        </p>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2 md:contents md:mt-0">
                        <time
                          dateTime={row.createdAt || undefined}
                          className="text-[12px] text-ink-600 md:col-start-1 md:row-start-1"
                        >
                          <span className="sr-only">
                            {t("client.finance.col.date", "Date")}:{" "}
                          </span>
                          {formatDate(row.createdAt)}
                        </time>
                        <span className="md:col-start-3 md:row-start-1">
                          <Badge
                            tone={
                              KIND_BY_VALUE[row.kind]?.tone || "slate"
                            }
                          >
                            {kindLabel(row.kind, t)}
                          </Badge>
                        </span>
                        <span className="ml-auto md:col-start-5 md:row-start-1 md:ml-0 md:justify-self-end">
                          {canDownload ? (
                            <Button
                              variant="secondary"
                              icon={FileDown}
                              loading={downloadingId === row.id}
                              aria-label={t(
                                "client.finance.invoiceAria",
                                "Download invoice for order {id}",
                                { id: row.orderId },
                              )}
                              onClick={() => handleInvoice(row)}
                            >
                              {downloadingId === row.id
                                ? t(
                                    "client.finance.invoicePreparing",
                                    "Preparing…",
                                  )
                                : t("client.finance.invoice", "Invoice")}
                            </Button>
                          ) : (
                            <span className="text-[12px] text-ink-400">
                              —
                            </span>
                          )}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <Pagination
                page={meta.page || page}
                totalPages={meta.totalPages || 1}
                onChange={setPage}
                label={t(
                  "client.finance.pagination",
                  "Transactions pages",
                )}
              />
            </>
          )}
        </Card>
      )}

      {!ledgerError && !ledgerLoading && rows.length > 0 && (
        <p className="text-[12px] leading-relaxed text-ink-500">
          {t(
            "client.finance.signedHint",
            "Amounts with a plus are refunds or credit added. Amounts with a minus were paid from your account.",
          )}
        </p>
      )}
    </div>
  );
}
