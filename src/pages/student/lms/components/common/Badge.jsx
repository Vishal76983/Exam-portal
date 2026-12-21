const VARIANTS = {
  blue: 'bg-brand-soft text-brand border-ice',
  navy: 'bg-navy-50 text-navy border-navy-100',
  purple: 'bg-accent-purpleSoft text-accent-purple border-purple-200',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  red: 'bg-rose-50 text-rose-700 border-rose-200',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function Badge({ children, variant = 'blue', className = '' }) {
  const style = VARIANTS[variant] || VARIANTS.blue;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style} ${className}`}
    >
      {children}
    </span>
  );
}
