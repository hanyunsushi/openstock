import { ArrowDownRight, ArrowUpRight } from "@/components/icons";

// Direction is carried by colour and arrow, so it never relies on colour alone.
const ChangePill = ({ value, locale = 'en-US' }: { value?: number | null; locale?: string }) => {
    if (value == null || !Number.isFinite(value)) return <span className="pill">—</span>;
    if (value === 0) return <span className="pill">{(0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</span>;
    const up = value > 0;
    return (
        <span className={up ? 'pill is-up' : 'pill is-down'} aria-label={`${up ? '+' : ''}${value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}>
            {up ? <ArrowUpRight /> : <ArrowDownRight />}
            <span className="num">{Math.abs(value).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</span>
        </span>
    );
};

export default ChangePill;
