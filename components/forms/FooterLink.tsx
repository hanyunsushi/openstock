import React from 'react'
import Link from "next/link";

const FooterLink = ({text, linkText, href}: FooterLinkProps)  => {
    return (
        <div className="text-center pt-4">
            <p className="text-sm text-faint">
                {text}{` `}
                <Link data-testid="form-footer-link" href={href} className="footer-link">
                    {linkText}
                </Link>
            </p>
        </div>
    )
}
export default FooterLink
