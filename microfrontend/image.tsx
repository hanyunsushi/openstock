import React from 'react';
export default function Image({src,alt,fill,priority: _priority,...props}:React.ImgHTMLAttributes<HTMLImageElement>&{fill?:boolean;priority?:boolean}) {
    const source=src==='/assets/icons/odsLogo.svg'?new URL('../public/assets/icons/odsLogo.svg',import.meta.url).href:src;
    return <img {...props} alt={alt} src={source} style={{...props.style,...(fill?{position:'absolute',inset:0,width:'100%',height:'100%'}:{})}}/>;
}
