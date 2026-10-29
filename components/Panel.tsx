import React from "react";
import { cn } from "@/lib/utils";

type PanelProps = {
    title?: string;
    sub?: React.ReactNode;
    action?: React.ReactNode;
    className?: string;
    bodyClassName?: string;
    children: React.ReactNode;
};

// 展示信息模块：一级分组使用浅灰底，二级独立内容使用白底。
const Panel = ({ title, sub, action, className, bodyClassName, children }: PanelProps) => (
    <section className={cn('hatch', className)}>
        {title && (
            <div className="section-head">
                <div className="min-w-0">
                    <h2 className="section-title">{title}</h2>
                    {sub && <p className="section-sub">{sub}</p>}
                </div>
                {action}
            </div>
        )}
        <div className={cn('card', bodyClassName)}>{children}</div>
    </section>
);

export default Panel;
