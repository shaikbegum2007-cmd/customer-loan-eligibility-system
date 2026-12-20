import { ArrowRight, BriefcaseBusiness, ChevronRight, FileCheck2 } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

export default function AdminCharts({ data, monthly, doughnutData }) {
  const maxLoanTypeCount = Math.max(1, ...data.loan_types.map((item) => item.value));
  return <>
    <div className="charts-grid">
      <section className="panel chart-panel">
        <div className="panel-heading"><div><h2>Application activity</h2><p>Submissions over the last recorded months</p></div><span className="chart-period">By month</span></div>
        <div className="chart-area">{monthly.length ? <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={monthly} margin={{ top: 12, right: 12, left: -20, bottom: 0 }}>
            <defs><linearGradient id="activityGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#607d8b" stopOpacity={0.24} /><stop offset="95%" stopColor="#607d8b" stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid stroke="#e9dfdb" vertical={false} />
            <XAxis dataKey="shortMonth" axisLine={false} tickLine={false} tick={{ fill: "#737f87", fontSize: 11 }} dy={10} />
            <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#737f87", fontSize: 11 }} />
            <Tooltip contentStyle={{ border: "1px solid #e9dfdb", borderRadius: 10, fontSize: 12, background: "#fffcfa" }} />
            <Area type="monotone" dataKey="applications" stroke="#607d8b" strokeWidth={2.5} fill="url(#activityGradient)" />
          </AreaChart>
        </ResponsiveContainer> : <ChartEmpty text="Application activity will appear here as requests are submitted." />}</div>
      </section>
      <section className="panel chart-panel distribution-panel">
        <div className="panel-heading"><div><h2>Application status</h2><p>Current review distribution</p></div></div>
        {doughnutData.length ? <>
          <div className="donut-wrap"><ResponsiveContainer width="100%" height="100%">
            <PieChart><Pie data={doughnutData} dataKey="value" nameKey="name" innerRadius={66} outerRadius={88} paddingAngle={4} stroke="none">
              {doughnutData.map((item) => <Cell key={item.name} fill={item.color} />)}
            </Pie><Tooltip /></PieChart>
          </ResponsiveContainer><div className="donut-center"><strong>{data.total}</strong><span>applications</span></div></div>
          <div className="legend-list">{doughnutData.map((item) => <div key={item.name}><span><i style={{ background: item.color }} />{item.name}</span><strong>{item.value}</strong></div>)}</div>
        </> : <ChartEmpty text="Statuses will appear once applications are submitted." />}
      </section>
    </div>
    <div className="charts-grid lower-charts">
      <section className="panel chart-panel type-chart">
        <div className="panel-heading"><div><h2>Loan type distribution</h2><p>Applications by requested product</p></div><Link className="subtle-link" to="/admin/applications">View all <ArrowRight size={14} /></Link></div>
        {data.loan_types.length ? <div className="type-bars">{data.loan_types.map((item) => <div className="type-bar-row" key={item.name}><span>{item.name}</span><div className="type-track"><i style={{ width: `${Math.max(4, item.value / maxLoanTypeCount * 100)}%` }} /></div><strong>{item.value}</strong></div>)}</div> : <ChartEmpty text="Loan type data will appear here." />}
      </section>
      <section className="panel chart-panel quick-panel">
        <div className="panel-heading"><div><h2>Quick links</h2><p>Get to where you need to be</p></div></div>
        <Link to="/admin/applications" className="quick-link"><span className="quick-icon"><FileCheck2 size={17} /></span><span><strong>Review applications</strong><small>Search, verify, and update requests</small></span><ChevronRight size={17} /></Link>
        <Link to="/admin/customers" className="quick-link"><span className="quick-icon mint"><BriefcaseBusiness size={17} /></span><span><strong>Customer directory</strong><small>View registered customer accounts</small></span><ChevronRight size={17} /></Link>
      </section>
    </div>
  </>;
}

function ChartEmpty({ text }) {
  return <div className="chart-empty"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 19V5m0 14h18M5 15l4-4 4 3 6-7" /><path d="M18 7h1v1" /></svg></span><p>{text}</p></div>;
}
