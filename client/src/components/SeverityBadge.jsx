const styles = {
  Low: "bg-slate-100 text-slate-700 ring-slate-200",
  Medium: "bg-blue-50 text-blue-700 ring-blue-200",
  High: "bg-amber-50 text-amber-700 ring-amber-200",
  Critical: "bg-rose-50 text-rose-700 ring-rose-200",
};

export default function SeverityBadge({ value }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        styles[value] ?? styles.Low
      }`}
    >
      {value === "Critical" && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {value}
    </span>
  );
}
