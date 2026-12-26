interface AdminHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export function AdminHeader({ title, subtitle, action }: AdminHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 px-5 pb-2 pt-6 md:px-8 md:pt-8 print:hidden">
      <div>
        <h1 className="font-bold tracking-tight text-3xl leading-tight">{title}</h1>
        {subtitle && <p className="text-slate-500">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </header>
  );
}
