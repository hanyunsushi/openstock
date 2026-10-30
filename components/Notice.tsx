import type {ReactNode} from 'react';
import {Info,AlertTriangle} from '@/components/icons';
// 提示信息 / 警告信息：保留业务语义和正文，以图形区分提醒级别。
export default function Notice({children,kind='info'}:{children:ReactNode;kind?:'info'|'warning'|'error'}){
    const Icon=kind==='info'?Info:AlertTriangle;
    return <div className={`notice notice-with-icon ${kind==='info'?'':`is-${kind}`}`} role={kind==='error'?'alert':'status'}><span className="notice-icon"><Icon/></span><div className="notice-body">{children}</div></div>;
}
