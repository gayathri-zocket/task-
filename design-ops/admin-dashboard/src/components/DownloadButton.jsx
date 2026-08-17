import { useState } from 'react';
import { Download } from 'lucide-react';

export default function DownloadButton({ targetId }) {
  const [loading, setLoading] = useState(false);

  async function handleDownload() {
    setLoading(true);
    try {
      const { default: html2canvas } = await import('html2canvas');
      const { jsPDF }                = await import('jspdf');

      const el = document.getElementById(targetId);
      if (!el) return;

      const canvas = await html2canvas(el, {
        scale: 2, useCORS: true,
        backgroundColor: '#0c0c10',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf     = new jsPDF({ orientation: 'landscape', unit: 'px', format: [canvas.width / 2, canvas.height / 2] });
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2, canvas.height / 2);
      pdf.save(`design-ops-report-${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button onClick={handleDownload} disabled={loading}
      className="btn-ghost !py-1.5 text-xs" title="Export PDF">
      <Download size={13} />
      {loading ? 'Exporting…' : 'Export'}
    </button>
  );
}
