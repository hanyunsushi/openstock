/* eslint-disable @next/next/no-img-element -- Next image runtime is unavailable in the native ESM bundle. */
import React from 'react';
export default function Image({src,alt,fill,priority: _priority,unoptimized:_unoptimized,...props}:React.ImgHTMLAttributes<HTMLImageElement>&{fill?:boolean;priority?:boolean;unoptimized?:boolean}) {
    void _priority; void _unoptimized;
    const source=src==='/brand/kreeper-logo.png'?new URL('../public/brand/kreeper-logo.png',import.meta.url).href:src==='/assets/icons/odsLogo.svg'?new URL('../public/assets/icons/odsLogo.svg',import.meta.url).href:src;
    return <img {...props} alt={alt} src={source} style={{...props.style,...(fill?{position:'absolute',inset:0,width:'100%',height:'100%'}:{})}}/>;
}
