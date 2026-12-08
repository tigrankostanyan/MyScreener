type GaugeSource = number | (() => number);

interface GaugeEntry {
  labelStr: string;
  source: GaugeSource;
}

interface HistogramEntry {
  labelStr: string;
  buckets: number[];
  bucketCounts: number[]; 
  sum: number;
  count: number;
}

export const DURATION_BUCKETS = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10];

function escapeLabelValue(v: string): string {
  return v.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

function serializeLabels(labels?: Record<string, string>): string {
  if (!labels || Object.keys(labels).length === 0) return '';
  const parts = Object.keys(labels)
    .sort()
    .map((k) => `${k}="${escapeLabelValue(labels[k])}"`);
  return `{${parts.join(',')}}`;
}

function baseName(fullKey: string): string {
  const brace = fullKey.indexOf('{');
  return brace === -1 ? fullKey : fullKey.slice(0, brace);
}

export class MetricsService {
  private static instance: MetricsService;

  private counters = new Map<string, number>();
  private histograms = new Map<string, HistogramEntry>();
  private gauges = new Map<string, GaugeEntry>();

  private constructor() {}

  public static getInstance(): MetricsService {
    if (!MetricsService.instance) {
      MetricsService.instance = new MetricsService();
    }
    return MetricsService.instance;
  }

  public inc(name: string, labels?: Record<string, string>, value = 1): void {
    const key = `${name}${serializeLabels(labels)}`;
    this.counters.set(key, (this.counters.get(key) ?? 0) + value);
  }

  public observe(name: string, value: number, labels?: Record<string, string>): void {
    this.observeWithBuckets(name, value, DURATION_BUCKETS, labels);
  }

  public observeWithBuckets(name: string, value: number, buckets: number[], labels?: Record<string, string>): void {
    const key = `${name}${serializeLabels(labels)}`;
    let entry = this.histograms.get(key);
    if (!entry) {
      entry = {
        labelStr: serializeLabels(labels),
        buckets: [...buckets],
        bucketCounts: new Array(buckets.length).fill(0),
        sum: 0,
        count: 0,
      };
      this.histograms.set(key, entry);
    }
    entry.sum += value;
    entry.count += 1;
    for (let i = 0; i < entry.buckets.length; i++) {
      if (value <= entry.buckets[i]) entry.bucketCounts[i] += 1;
    }
  }

  public setGauge(name: string, value: number, labels?: Record<string, string>): void {
    this.registerGauge(name, value, labels);
  }

  public registerGauge(name: string, source: GaugeSource, labels?: Record<string, string>): void {
    this.gauges.set(`${name}${serializeLabels(labels)}`, { labelStr: serializeLabels(labels), source });
  }

  public render(): string {
    const lines: string[] = [];
    const typeEmitted = new Set<string>();

    const emitType = (base: string, type: string): void => {
      if (typeEmitted.has(base)) return;
      typeEmitted.add(base);
      lines.push(`# TYPE ${base} ${type}`);
    };

    lines.push('# TYPE process_uptime_seconds gauge', `process_uptime_seconds ${(Math.floor(process.uptime() * 1000) / 1000).toString()}`);
    const mem = process.memoryUsage();
    lines.push(
      '# TYPE process_memory_bytes gauge',
      `process_memory_rss_bytes ${mem.rss}`,
      `process_memory_heap_used_bytes ${mem.heapUsed}`,
      `process_memory_heap_total_bytes ${mem.heapTotal}`
    );

    for (const [key, entry] of this.gauges.entries()) {
      emitType(baseName(key), 'gauge');
      let value: number;
      try {
        const raw = typeof entry.source === 'function' ? entry.source() : entry.source;
        value = Number(raw);
      } catch {
        value = 0;
      }
      lines.push(`${key} ${Number.isFinite(value) ? value : 0}`);
    }

    for (const [key, value] of this.counters.entries()) {
      emitType(baseName(key), 'counter');
      lines.push(`${key} ${value}`);
    }

    for (const [key, entry] of this.histograms.entries()) {
      const base = baseName(key);
      emitType(base, 'histogram');
      const labelPrefix = entry.labelStr.length ? entry.labelStr.slice(0, -1) : '{';
      const bucketLine = (le: string): string => `${base}_bucket${labelPrefix},le="${le}"}`;
      for (let i = 0; i < entry.buckets.length; i++) {
        lines.push(`${bucketLine(entry.buckets[i].toString())} ${entry.bucketCounts[i]}`);
      }
      lines.push(`${bucketLine('+Inf')} ${entry.count}`);
      lines.push(`${base}_sum${entry.labelStr} ${entry.sum}`);
      lines.push(`${base}_count${entry.labelStr} ${entry.count}`);
    }

    return lines.join('\n') + '\n';
  }
}
