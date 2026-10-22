import { ArrowDownRight, ArrowUpRight } from "lucide-react";

// Direction is carried by colour and arrow, so it never relies on colour alone.
const ChangePill = ({ value, locale = 'en-US' }: { value?: number | null; locale?: string }) => {
    if (value == null || !Number.isFinite(value)) return <span className="pill">—</span>;
    if (value === 0) return <span className="pill">{(0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</span>;
    const up = value > 0;
    return (
        <span className={up ? 'pill is-up' : 'pill is-down'}>
            {up ? <ArrowUpRight /> : <ArrowDownRight />}
            {Math.abs(value).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
        </span>
    );
};

export default ChangePill;
