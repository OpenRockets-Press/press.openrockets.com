import { useState } from 'react';

interface ImageWithShimmerProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
}

export function ImageWithShimmer({wrapperClassName='',className='',src,alt,style,onLoad,onError,...props}:ImageWithShimmerProps) {
  const [loadedSrc,setLoadedSrc]=useState<string|undefined>();
  const loaded=Boolean(src&&loadedSrc===src);
  return (
    <div className={'image-shimmer-wrapper '+wrapperClassName} style={{position:'relative',overflow:'hidden',width:'100%',height:'100%',background:'white',...style}}>
      <img {...props} src={src} alt={alt} className={className}
        onLoad={event=>{setLoadedSrc(src);onLoad?.(event)}} onError={event=>{setLoadedSrc(undefined);onError?.(event)}}
        style={{...style,opacity:loaded?1:0,transition:'opacity .25s ease-in-out',width:'100%',height:'100%',position:'relative'}} />
    </div>
  );
}
