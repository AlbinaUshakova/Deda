export default function DiscoverySignal({ label = 'Ага!' }: { label?: string }) {
  return <span className="discovery-signal">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 3v5m0 8v5M3 12h5m8 0h5M5.6 5.6l3 3m6.8 6.8 3 3m0-12.8-3 3m-6.8 6.8-3 3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
      <circle cx="12" cy="12" r="2.5" fill="currentColor"/>
    </svg>
    <span>{label}</span>
  </span>;
}
