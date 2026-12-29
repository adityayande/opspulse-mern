const SEVERITY_MAP = {
  'SEV-1': 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  'SEV-2': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'SEV-3': 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'SEV-4': 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

const INCIDENT_STATUS_MAP = {
  open: { label: 'Open', style: 'bg-rose-500/10 text-rose-300 border-rose-500/25', dot: 'bg-rose-400' },
  investigating: {
    label: 'Investigating',
    style: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
    dot: 'bg-sky-400 animate-pulse',
  },
  mitigated: {
    label: 'Mitigated',
    style: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    dot: 'bg-amber-400',
  },
  resolved: {
    label: 'Resolved',
    style: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
    dot: 'bg-emerald-400',
  },
};

const SERVICE_STATUS_MAP = {
  operational: {
    label: 'Operational',
    style: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
    dot: 'bg-emerald-400',
  },
  degraded: {
    label: 'Degraded',
    style: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    dot: 'bg-amber-400',
  },
  outage: {
    label: 'Outage',
    style: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dot: 'bg-rose-400 animate-pulse',
  },
  maintenance: {
    label: 'Maintenance',
    style: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25',
    dot: 'bg-indigo-400',
  },
};

const ENV_MAP = {
  production: 'bg-violet-500/10 text-violet-300 border-violet-500/25',
  staging: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  development: 'bg-slate-500/10 text-slate-300 border-slate-500/25',
};

export function SeverityBadge({ severity }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${
        SEVERITY_MAP[severity] || SEVERITY_MAP['SEV-4']
      }`}
    >
      {severity}
    </span>
  );
}

export function IncidentStatusBadge({ status }) {
  const cfg = INCIDENT_STATUS_MAP[status] || INCIDENT_STATUS_MAP.open;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function ServiceStatusBadge({ status }) {
  const cfg = SERVICE_STATUS_MAP[status] || SERVICE_STATUS_MAP.operational;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function EnvBadge({ environment }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
        ENV_MAP[environment] || ENV_MAP.development
      }`}
    >
      {environment}
    </span>
  );
}
