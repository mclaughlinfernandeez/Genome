import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';

// --- TYPE DEFINITIONS ---
interface GenomicData {
  id: string;
  chromosome: string;
  start: number;
  end: number;
  strand: '+' | '-';
  sequence: string;
}

// --- SAMPLE DATA ---
const sampleData: GenomicData[] = [
  { id: 'gene_001', chromosome: 'chr1', start: 10530, end: 11590, strand: '+', sequence: 'ATGACGTAGCTAGCATGCGTACGTAGCTAGCTAGCTACGTAGCTAGCTAGCTAGCTAGCTAGCTACGTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCT' },
  { id: 'gene_002', chromosome: 'chr1', start: 22800, end: 23950, strand: '-', sequence: 'CGTATAGCTAGCTAGCCGTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAG' },
  { id: 'exon_003', chromosome: 'chr2', start: 35100, end: 35350, strand: '+', sequence: 'GATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACA' },
  { id: 'enh_004', chromosome: 'chrX', start: 150020, end: 150820, strand: '+', sequence: 'AAATTGCCGTGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGATTACAGAT' },
  { id: 'gene_005', chromosome: 'chrX', start: 205000, end: 205900, strand: '-', sequence: 'TTTGCGTAGCTAGCATGCGTACGTAGCTAGCTAGCTACGTAGCTAGCTAGCTAGCTAGCTAGCTACGTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCT' },
];

// --- UTILITY FUNCTIONS ---
const downloadFile = (content: string, fileName: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const wrapText = (text: string, lineLength: number = 80): string => {
  const regex = new RegExp(`.{1,${lineLength}}`, 'g');
  return text.match(regex)?.join('\n') || '';
};


// --- MAIN APP COMPONENT ---
const App: React.FC = () => {
  const [data] = useState<GenomicData[]>(sampleData);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [fullGenome, setFullGenome] = useState<Record<string, string>>({});

  const handleExportFasta = () => {
    if (window.confirm('Are you sure you want to export the data as a FASTA file?')) {
      const fastaContent = data.map(item => 
        `>${item.id} | ${item.chromosome}:${item.start}-${item.end}\n${item.sequence}`
      ).join('\n\n');
      downloadFile(fastaContent, 'data.fasta', 'text/plain');
    }
  };

  const handleExportBed = () => {
    if (window.confirm('Are you sure you want to export the data as a BED file?')) {
      const bedContent = data.map(item => 
        `${item.chromosome}\t${item.start}\t${item.end}\t${item.id}\t0\t${item.strand}`
      ).join('\n');
      downloadFile(bedContent, 'data.bed', 'text/plain');
    }
  };

  const handleExportCsv = () => {
    if (window.confirm('Are you sure you want to save the data as a TXT (CSV) file?')) {
      const header = 'ID,Chromosome,Start,End,Strand,Sequence\n';
      const csvContent = data.map(item => 
        `${item.id},${item.chromosome},${item.start},${item.end},${item.strand},"${item.sequence}"`
      ).join('\n');
      downloadFile(header + csvContent, 'data.txt', 'text/csv');
    }
  };
  
  const generateFullGenome = () => {
    // FIX: Use a generic on `reduce` for better type inference and remove the type assertion on the initial value.
    const chromosomes = data.reduce<Record<string, GenomicData[]>>((acc, item) => {
        if (!acc[item.chromosome]) {
            acc[item.chromosome] = [];
        }
        acc[item.chromosome].push(item);
        return acc;
    }, {});

    const reconstructedGenome: Record<string, string> = {};

    for (const chr in chromosomes) {
        const features = chromosomes[chr];
        const maxEnd = Math.max(...features.map(f => f.end));
        // FIX: Explicitly type `sequenceArray` as `string[]` to avoid `any[]` type from `Array.fill`.
        // This prevents type errors in downstream code that consumes this function's output.
        const sequenceArray: string[] = Array(maxEnd).fill('N');

        features.forEach(feature => {
            for (let i = 0; i < feature.sequence.length; i++) {
                const pos = feature.start - 1 + i;
                if (pos < maxEnd) {
                    sequenceArray[pos] = feature.sequence[i];
                }
            }
        });
        reconstructedGenome[chr] = sequenceArray.join('');
    }
    return reconstructedGenome;
  };

  const handleShowFullGenome = () => {
    const genome = generateFullGenome();
    setFullGenome(genome);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleExportFullGenomeFasta = () => {
    const fastaContent = Object.entries(fullGenome)
        .map(([chr, sequence]) => `>${chr}\n${wrapText(sequence)}`)
        .join('\n\n');
    downloadFile(fastaContent, 'full_genome.fasta', 'text/plain');
    };

  return (
    <main className="container" role="main">
      <h1>Genomic Data Exporter</h1>
      <div className="table-wrapper">
        <table aria-label="Genomic Data Table">
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Chromosome</th>
              <th scope="col">Start</th>
              <th scope="col">End</th>
              <th scope="col">Strand</th>
              <th scope="col">Sequence</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.id}>
                <td>{item.id}</td>
                <td>{item.chromosome}</td>
                <td>{item.start}</td>
                <td>{item.end}</td>
                <td>{item.strand}</td>
                <td>{item.sequence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="controls">
        <button className="button" onClick={handleExportFasta}>Export as FASTA</button>
        <button className="button" onClick={handleExportBed}>Export as BED</button>
        <button className="button" onClick={handleExportCsv}>Save as TXT (CSV)</button>
        <button className="button" onClick={handleShowFullGenome}>Show Full Genome</button>
      </div>
      
      {isModalOpen && (
        <div className="modal-backdrop" onClick={handleCloseModal} role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <header className="modal-header">
                    <h2 id="modal-title">Reconstructed Full Genome</h2>
                    <button className="close-button" onClick={handleCloseModal} aria-label="Close modal">&times;</button>
                </header>
                <section className="modal-body">
                    {Object.entries(fullGenome).map(([chr, sequence]) => (
                        <div key={chr} className="genome-section">
                            <h3>Chromosome: {chr}</h3>
                            <pre><code>{wrapText(sequence, 100)}</code></pre>
                        </div>
                    ))}
                </section>
                <footer className="modal-footer">
                    <button className="button button-secondary" onClick={handleCloseModal}>Close</button>
                    <button className="button" onClick={handleExportFullGenomeFasta}>Export as FASTA</button>
                </footer>
            </div>
        </div>
      )}
    </main>
  );
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
