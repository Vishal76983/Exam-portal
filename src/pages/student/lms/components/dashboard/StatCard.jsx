export default function StatCard({
  icon: Icon,
  label,
  value,
  subtext,
  accent = 'blue',
  onClick,
}) {
  const styles = {
    blue: 'bg-ice-soft text-brand',
    navy: 'bg-navy-50 text-navy',
    purple: 'bg-accent-purpleSoft text-accent-purple',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className="lms-card-hover p-4 sm:p-5 text-left w-full flex flex-col justify-between group"
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 ${
            styles[accent] || styles.blue
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
        <span className="text-2xl font-heading font-bold text-navy">{value}</span>
      </div>
      <div className="mt-3">
        <p className="text-xs font-semibold text-navy">{label}</p>
        {subtext && <p className="text-[11px] text-slate-500 mt-0.5">{subtext}</p>}
      </div>
    </button>
  );
}
