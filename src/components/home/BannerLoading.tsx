import { useState } from "react";
import { pressAssetUrl } from "@/lib/pressAssetUrl";

const LOADER_SOURCE="https://cdn.pixabay.com/animation/2023/08/11/21/18/21-18-05-265_512.gif";

// The custom GIF is exclusive to the homepage presentation.
export function BannerLoading() {
  const [fallback,setFallback]=useState(false);
  const [failed,setFailed]=useState(false);
  return (
    <div role="status" aria-label="Loading slideshow">
      {!failed&&<img className="press-gif-spinner" src={fallback?LOADER_SOURCE:pressAssetUrl("/brand/press-loading.gif")} alt="" aria-hidden="true" width="48" height="48" onError={()=>fallback?setFailed(true):setFallback(true)}/>}
    </div>
  );
}
