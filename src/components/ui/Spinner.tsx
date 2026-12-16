import { useState } from "react";
import { pressAssetUrl } from "@/lib/pressAssetUrl";
const LOADER_SOURCE="https://cdn.pixabay.com/animation/2023/08/11/21/18/21-18-05-265_512.gif";
export function Spinner({ color: _color }: { color?: string }) {
  const [fallback,setFallback]=useState(false);
  const [failed,setFailed]=useState(false);
  return (
    <div className="google-spinner-wrapper" role="status" aria-label="Loading">
      {!failed&&<img className="press-gif-spinner" src={fallback?LOADER_SOURCE:pressAssetUrl("/brand/press-loading.gif")} alt="" aria-hidden="true" width="48" height="48" onError={()=>fallback?setFailed(true):setFallback(true)}/>}
    </div>
  );
}
