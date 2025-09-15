'use client';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import styles from './PriceBarChart.module.css';

export default function PriceBarChart({ data = [], title = "Price Comparison" }) {
  // Sample data if none provided
  const chartData = data.length > 0 ? data : [
    { vendor: "Vendor A", price: 2500, category: "Basic" },
    { vendor: "Vendor B", price: 3200, category: "Standard" },
    { vendor: "Vendor C", price: 2800, category: "Premium" },
    { vendor: "Vendor D", price: 4100, category: "Enterprise" }
  ];

  const colors = [
    'var(--km-primary)',
    'var(--km-accent)', 
    'var(--km-success)',
    'var(--km-warning)',
    'var(--km-danger)'
  ];

  const formatPrice = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className={styles.tooltip}>
          <p className={styles.tooltipLabel}>{label}</p>
          <p className={styles.tooltipValue}>
            {formatPrice(payload[0].value)}
          </p>
          {payload[0].payload.category && (
            <p className={styles.tooltipCategory}>
              {payload[0].payload.category}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className={styles.chartContainer}>
      <div className={styles.chartHeader}>
        <h3 className={styles.chartTitle}>{title}</h3>
        <div className={styles.chartSubtitle}>
          Comparing vendor pricing for procurement analysis
        </div>
      </div>
      
      <div className={styles.chartWrapper}>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={chartData}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <XAxis 
              dataKey="vendor" 
              tickLine={false} 
              axisLine={false}
              tick={{ fontSize: 12, fill: 'var(--km-ink-muted)' }}
              interval={0}
            />
            <YAxis 
              tickLine={false} 
              axisLine={false}
              tick={{ fontSize: 12, fill: 'var(--km-ink-muted)' }}
              tickFormatter={formatPrice}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="price" radius={[6, 6, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      
      <div className={styles.chartFooter}>
        <div className={styles.legend}>
          {chartData.map((item, index) => (
            <div key={index} className={styles.legendItem}>
              <div 
                className={styles.legendColor}
                style={{ backgroundColor: colors[index % colors.length] }}
              />
              <span className={styles.legendLabel}>
                {item.vendor} - {formatPrice(item.price)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
