import React from "react";
import type { IconComponent } from "@/components/icons";

// 展示信息模块：公开页面一级卡片，图标框使用中性色。
export default function IconCard({ icon: Icon, title, children, footer }: { icon: IconComponent; title: string; children: React.ReactNode; footer?: React.ReactNode }) {
    return (
        <div className="hatch">
            <div className="flex h-full flex-col gap-4 p-1">
                <span className="bento-ico size-[42px]"><Icon className="size-[18px]" /></span>
                <h3 className="text-[20px]">{title}</h3>
                <div className="text-[14px] leading-relaxed text-muted-foreground">{children}</div>
                {footer && <div className="mt-auto pt-1">{footer}</div>}
            </div>
        </div>
    );
}
