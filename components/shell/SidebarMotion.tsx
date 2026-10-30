'use client';

// Adapted from Kreeper First sidebar-motion (CC BY-NC-SA 4.0).
// Keep shared projection and wrapper blur separate; each list owns its hover state.
import {
    AnimatePresence,
    LayoutGroup,
    motion,
    type Variants,
} from 'framer-motion';
import {
    Children,
    cloneElement,
    isValidElement,
    useId,
    useState,
    type ReactElement,
    type ReactNode,
} from 'react';
import { useReducedMotion } from '@/components/motion/useReducedMotion';

export const sidebarSpring = {
    type: 'spring',
    stiffness: 360,
    damping: 32,
    mass: 0.6,
} as const;
export const labelVariants: Variants = {
    open: {
        x: 0,
        opacity: 1,
        transition: { x: { stiffness: 1000, velocity: -100 } },
    },
    closed: {
        x: -20,
        opacity: 0,
        transition: { x: { stiffness: 100 } },
    },
};
export const staggerVariants: Variants = {
    open: { transition: { staggerChildren: 0.03, delayChildren: 0.02 } },
};

export function SidebarLabel({
    children,
    className = '',
}: {
    children: ReactNode;
    className?: string;
}) {
    const reduce = useReducedMotion();
    return (
        <motion.span
            variants={
                reduce
                    ? {
                          open: { opacity: 1, x: 0 },
                          closed: { opacity: 0, x: 0 },
                      }
                    : labelVariants
            }
            transition={reduce ? { duration: 0 } : undefined}
            className={`sidebar-copy ${className}`}
        >
            {children}
        </motion.span>
    );
}

export function SidebarList({ children }: { children: ReactNode }) {
    const id = useId();
    const reduce = useReducedMotion();
    const [hover, setHover] = useState<string | null>(null);
    const [focus, setFocus] = useState<string | null>(null);
    const active = hover ?? focus;
    return (
        <LayoutGroup id={id}>
            <motion.div
                layoutRoot
                className="sidebar-motion-list"
                onPointerLeave={() => setHover(null)}
                onBlurCapture={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget))
                        setFocus(null);
                }}
            >
                {Children.toArray(children)
                    .filter(isValidElement)
                    .map((child, i) => {
                        const el = child as ReactElement<{
                            className?: string;
                            children?: ReactNode;
                            'aria-current'?: string;
                        }>;
                        const key = String(el.key ?? i);
                        const selected = el.props['aria-current'] === 'page' || el.props.className?.split(' ').includes('is-active');
                        return (
                            <div
                                key={key}
                                className="sidebar-motion-row"
                                onPointerEnter={(event) => {
                                    if (event.pointerType !== 'touch')
                                        setHover(key);
                                }}
                                onFocusCapture={() => setFocus(key)}
                            >
                                {selected && (
                                    <motion.span
                                        layoutId="selected"
                                        className="sidebar-selected-surface"
                                        aria-hidden="true"
                                        transition={
                                            reduce
                                                ? { duration: 0 }
                                                : sidebarSpring
                                        }
                                    />
                                )}
                                <AnimatePresence
                                    initial={false}
                                    custom={!!active}
                                >
                                    {active === key && (
                                        <motion.span
                                            key="hover"
                                            className="sidebar-hover-wrap"
                                            aria-hidden="true"
                                            custom={!!active}
                                            initial={{
                                                opacity: 0,
                                                filter: reduce
                                                    ? 'none'
                                                    : 'blur(6px)',
                                            }}
                                            animate={{
                                                opacity: 1,
                                                filter: reduce
                                                    ? 'none'
                                                    : 'blur(0px)',
                                            }}
                                            variants={{
                                                exit: (hasActive: boolean) => hasActive
                                                    ? { opacity: 1, filter: 'blur(0px)' }
                                                    : { opacity: 0, filter: reduce ? 'none' : 'blur(6px)' },
                                            }}
                                            exit="exit"
                                            transition={{
                                                duration: reduce ? 0 : 0.18,
                                            }}
                                        >
                                            <motion.span
                                                layoutId="hover"
                                                className="sidebar-hover-surface"
                                                transition={
                                                    reduce
                                                        ? { duration: 0 }
                                                        : sidebarSpring
                                                }
                                            />
                                        </motion.span>
                                    )}
                                </AnimatePresence>
                                {cloneElement(el, {
                                    className: `${el.props.className ?? ''} sidebar-motion-link`,
                                })}
                            </div>
                        );
                    })}
            </motion.div>
        </LayoutGroup>
    );
}
