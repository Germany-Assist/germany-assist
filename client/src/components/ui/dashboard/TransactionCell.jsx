const TransactionCell = ({
  subtext,
// eslint-disable-next-line no-unused-vars
  icon: IconComponent = History, // Default icon
  variant = "default", // "default", "danger", "success"
  title,
  id,
}) => {
  const variants = {
    default: "bg-paper-subtle text-ink-600",
    danger: "bg-red-50 text-red-700",
    success: "bg-emerald-50 text-emerald-700",
  };

  return (
    <div className="flex items-center gap-3">
      <div className={`p-2 rounded-xl ${variants[variant]}`}>
        <IconComponent size={16} />
      </div>

      <div>
        <p className="text-lg font-semibold tracking-tight tabular-nums text-ink-950">{title ?? id}</p>
        <p className="text-xs font-medium tabular-nums text-ink-500">
          {subtext}
        </p>
      </div>
    </div>
  );
};

export default TransactionCell;
