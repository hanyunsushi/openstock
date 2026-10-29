'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from '@/components/icons';
import { useId, useState, type ReactNode } from 'react';
import { useReducedMotion } from './useReducedMotion';

export default function Disclosure({
    title,
    children,
    testId,
}: {
    title: string;
    children: ReactNode;
    testId: string;
}) {
    const [open, setOpen] = useState(false);
    const id = useId();
    const reduce = useReducedMotion();
    return (
        <div className="disclosure">
            <h3>
                <button
                    id={`${id}-trigger`}
                    data-testid={testId}
                    className="disclosure-trigger"
                    type="button"
                    aria-expanded={open}
                    aria-controls={`${id}-body`}
                    onClick={() => setOpen((value) => !value)}
                >
                    {title}
                    <motion.span
                        animate={{ rotate: open ? 180 : 0 }}
                        transition={{ duration: reduce ? 0 : 0.25 }}
                    >
                        <ChevronDown aria-hidden="true" />
                    </motion.span>
                </button>
            </h3>
            <AnimatePresence initial={false}>
                {open && (
                    <motion.div
                        key="body"
                        id={`${id}-body`}
                        role="region"
                        aria-labelledby={`${id}-trigger`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                            duration: reduce ? 0 : open ? 0.2 : 0.14,
                            ease: [0.16, 1, 0.3, 1],
                        }}
                        className="disclosure-body"
                    >
                        <motion.div
                            initial={{
                                y: reduce ? 0 : -6,
                                filter: reduce ? 'none' : 'blur(3px)',
                            }}
                            animate={{ y: 0, filter: 'none' }}
                            transition={{ duration: reduce ? 0 : 0.18 }}
                        >
                            {children}
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
