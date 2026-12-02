import { useState, useEffect, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { Spinner } from '@/components/ui/Spinner';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PDFCoverProps {
  url: string;
}

export function PDFCover({ url }: PDFCoverProps) {
  const host = useRef<HTMLDivElement>(null);
  const [near,setNear]=useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [pdfData, setPdfData] = useState<string | null>(null);

  useEffect(()=>{
    if(!host.current)return;
    if(!('IntersectionObserver' in window)){setNear(true);return;}
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){setNear(true);observer.disconnect();}
    },{rootMargin:'200px'});
    observer.observe(host.current);
    return ()=>observer.disconnect();
  },[]);

  useEffect(() => {
    if(!near)return;
    const controller=new AbortController();
    let active=true, objectUrl:string|undefined;
    setLoading(true);setError(false);setPdfData(null);
    fetch(url,{signal:controller.signal})
      .then(async res => {
        if (!res.ok) throw new Error('Failed to fetch PDF');
        const contentType=res.headers.get('content-type');
        if(contentType && !contentType.includes('pdf') && !contentType.includes('octet-stream')) throw new Error('Not a PDF file');
        const buffer=await res.arrayBuffer();
        if(String.fromCharCode(...new Uint8Array(buffer.slice(0,5)))!=='%PDF-')throw new Error('Invalid PDF format');
        if(!active)return;
        objectUrl=URL.createObjectURL(new Blob([buffer],{type:'application/pdf'}));
        setPdfData(objectUrl);
      })
      .catch(()=>{if(active){setError(true);setLoading(false);}});
    return ()=>{active=false;controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[url,near]);

  if (error) {
    return (
      <div style={{ width: '100%', height: '100%', overflow: 'hidden', backgroundColor: '#f0f0f0' }}>
        <img src="/brand/imagifact.png" alt="Artifact Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
    );
  }

  return (
    <div ref={host} style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f0f0f0' }}>
      {!near && <img src="/brand/imagifact.png" alt="" loading="lazy" style={{width:'100%',height:'100%',objectFit:'contain'}} />}
      {near && loading && (
        <div style={{ position: 'absolute', zIndex: 1 }}>
          <Spinner />
        </div>
      )}
      {pdfData && (
        <Document
          file={pdfData}
          onLoadSuccess={() => setLoading(false)}
          onLoadError={(err) => {
            setError(true);
            setLoading(false);
          }}
          loading={null}
        >
          <Page 
            pageNumber={1} 
            width={400} 
            renderTextLayer={false} 
            renderAnnotationLayer={false}
            loading={null}
          />
        </Document>
      )}
    </div>
  );
}
