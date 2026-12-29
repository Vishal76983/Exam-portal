/**
 * Reusable Recharts visualizations for Teacher Examination Analytics & Reports.
 * Styled exclusively with the StreamLine Tech navy/blue/ice-blue palette.
 */
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

function ChartEmpty({ message }) {
  return (
    <div className="trp-chart-empty">
      <span>{message}</span>
    </div>
  );
}

const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #d1dce8',
  borderRadius: '8px',
  fontSize: '0.8rem',
  color: '#142b4a'
};

export function ExamComparisonChart({ rows }) {
  const data = rows
    .filter((r) => r.avgPct !== null || r.passPct !== null)
    .map((r) => ({
      name: r.shortName,
      fullName: r.examName,
      avgPct: r.avgPct,
      passPct: r.passPct
    }));

  if (!data.length) {
    return (
      <ChartEmpty message="No evaluated examination scores available for the active filters." />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 18 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: '#5b6b82' }}
          interval={0}
          angle={-15}
          textAnchor="end"
          height={48}
        />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5b6b82' }} unit="%" />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          formatter={(val, name) => [val !== null ? `${val}%` : 'Pending', name]}
          labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
        />
        <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
        <Bar
          dataKey="avgPct"
          name="Average Score %"
          fill="#3478c8"
          radius={[4, 4, 0, 0]}
          maxBarSize={36}
        />
        <Bar
          dataKey="passPct"
          name="Pass % (Finalized)"
          fill="#142b4a"
          radius={[4, 4, 0, 0]}
          maxBarSize={36}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function PassFailPieChart({ distribution }) {
  if (!distribution.length) {
    return (
      <ChartEmpty message="No student result or attendance records match the active filters." />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={distribution}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="48%"
          innerRadius={56}
          outerRadius={88}
          paddingAngle={2}
        >
          {distribution.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: '0.76rem' }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function StudentProgressLineChart({ chartData }) {
  if (!chartData.length) {
    return (
      <ChartEmpty message="No evaluated examination scores available yet for this student." />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={chartData} margin={{ top: 12, right: 20, left: -12, bottom: 16 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: '#5b6b82' }}
          interval={0}
          angle={-10}
          textAnchor="end"
          height={44}
        />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5b6b82' }} unit="%" />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          formatter={(val, _, item) => [
            `${val}% (${item.payload.marks})`,
            'Score'
          ]}
          labelFormatter={(_, payload) =>
            payload?.[0]?.payload
              ? `${payload[0].payload.examName} • ${payload[0].payload.resultStatus}`
              : ''
          }
        />
        <ReferenceLine
          y={40}
          stroke="#d97706"
          strokeDasharray="4 4"
          label={{ value: 'Pass 40%', position: 'insideTopRight', fill: '#92400e', fontSize: 10 }}
        />
        <Line
          type="monotone"
          dataKey="percent"
          name="Exam Score %"
          stroke="#3478c8"
          strokeWidth={3}
          dot={{ r: 5, fill: '#142b4a', stroke: '#8ec5f5', strokeWidth: 2 }}
          activeDot={{ r: 7 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function SubjectPerformanceChart({ rows }) {
  const data = rows
    .filter((r) => r.avgPct !== null || r.objectivePct !== null || r.descriptivePct !== null)
    .map((r) => ({
      name: r.subjectCode || r.subjectName,
      fullName: `${r.subjectCode} – ${r.subjectName}`,
      avgPct: r.avgPct,
      objectivePct: r.objectivePct,
      descriptivePct: r.descriptivePct
    }));

  if (!data.length) {
    return (
      <ChartEmpty message="No evaluated subject-level performance data available yet." />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5b6b82' }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5b6b82' }} unit="%" />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          formatter={(val, name) => [val !== null ? `${val}%` : 'N/A', name]}
          labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
        />
        <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
        <Bar dataKey="avgPct" name="Average %" fill="#142b4a" radius={[4, 4, 0, 0]} maxBarSize={34} />
        <Bar dataKey="objectivePct" name="Objective %" fill="#3478c8" radius={[4, 4, 0, 0]} maxBarSize={34} />
        <Bar dataKey="descriptivePct" name="Descriptive %" fill="#8ec5f5" radius={[4, 4, 0, 0]} maxBarSize={34} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function BatchComparisonChart({ rows }) {
  const data = rows
    .filter((r) => r.avgPct !== null || r.passPct !== null)
    .map((r) => ({
      batch: r.batch,
      avgPct: r.avgPct,
      passPct: r.passPct
    }));

  if (!data.length) {
    return (
      <ChartEmpty message="No evaluated batch performance data available for the active filters." />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="batch" tick={{ fontSize: 11, fill: '#5b6b82' }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5b6b82' }} unit="%" />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          formatter={(val, name) => [val !== null ? `${val}%` : 'Pending Finalization', name]}
        />
        <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
        <Bar dataKey="passPct" name="Pass % (Finalized)" fill="#3478c8" radius={[4, 4, 0, 0]} maxBarSize={42} />
        <Bar dataKey="avgPct" name="Average Score %" fill="#142b4a" radius={[4, 4, 0, 0]} maxBarSize={42} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function AttendanceEvalChart({ rows }) {
  if (!rows.length) {
    return <ChartEmpty message="No examination attendance records match the active filters." />;
  }

  const data = rows.map((r) => ({
    name: r.shortName,
    fullName: r.examName,
    Evaluated: r.evaluated,
    'Pending Eval': r.pendingEval,
    Incomplete: r.incomplete,
    Absent: r.absent
  }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 18 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: '#5b6b82' }}
          interval={0}
          angle={-15}
          textAnchor="end"
          height={48}
        />
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5b6b82' }} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
        />
        <Legend wrapperStyle={{ fontSize: '0.76rem' }} />
        <Bar dataKey="Evaluated" stackId="a" fill="#15803d" maxBarSize={38} />
        <Bar dataKey="Pending Eval" stackId="a" fill="#d97706" maxBarSize={38} />
        <Bar dataKey="Incomplete" stackId="a" fill="#8ec5f5" maxBarSize={38} />
        <Bar dataKey="Absent" stackId="a" fill="#64748b" radius={[4, 4, 0, 0]} maxBarSize={38} />
      </BarChart>
    </ResponsiveContainer>
  );
}
